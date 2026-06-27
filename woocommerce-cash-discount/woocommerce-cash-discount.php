<?php
/**
 * Plugin Name: WooCommerce Cash on Pickup Discount
 * Description: Automatically applies a 99.99 EUR discount when the customer selects Cash on Pickup/Delivery as payment method for qualifying products.
 * Version: 1.0.0
 * Requires Plugins: woocommerce
 */

if ( ! defined( 'ABSPATH' ) ) exit;

// ─────────────────────────────────────────────
// CONFIGURATION
// Leave AVENDA_DISCOUNT_PRODUCT_IDS empty ([]) to apply the discount to ALL products.
// Otherwise list the WooCommerce product IDs that qualify for the offer.
//
// Example: define( 'AVENDA_DISCOUNT_PRODUCT_IDS', [42, 87, 103] );
// ─────────────────────────────────────────────
if ( ! defined( 'AVENDA_DISCOUNT_AMOUNT' ) ) {
    define( 'AVENDA_DISCOUNT_AMOUNT', 99.99 );
}

if ( ! defined( 'AVENDA_DISCOUNT_PRODUCT_IDS' ) ) {
    define( 'AVENDA_DISCOUNT_PRODUCT_IDS', [] ); // [] = all products qualify
}

if ( ! defined( 'AVENDA_DISCOUNT_PAYMENT_METHOD' ) ) {
    define( 'AVENDA_DISCOUNT_PAYMENT_METHOD', 'cod' ); // WooCommerce COD method ID
}


/**
 * Step 1 — Capture the payment method from the checkout AJAX update and
 *           persist it in the WC session so the fee hook can read it later.
 */
add_action( 'woocommerce_checkout_update_order_review', 'avenda_store_payment_method_in_session' );
function avenda_store_payment_method_in_session( $post_data ) {
    parse_str( $post_data, $data );
    if ( isset( $data['payment_method'] ) ) {
        WC()->session->set(
            'avenda_chosen_payment_method',
            sanitize_text_field( $data['payment_method'] )
        );
    }
}


/**
 * Step 2 — Add (or withhold) the discount fee during cart/checkout calculation.
 */
add_action( 'woocommerce_cart_calculate_fees', 'avenda_apply_cod_discount' );
function avenda_apply_cod_discount( WC_Cart $cart ) {
    // Skip in admin context (non-AJAX).
    if ( is_admin() && ! defined( 'DOING_AJAX' ) ) return;

    $chosen_method = WC()->session->get( 'avenda_chosen_payment_method' );

    if ( $chosen_method !== AVENDA_DISCOUNT_PAYMENT_METHOD ) return;
    if ( ! avenda_cart_has_qualifying_products( $cart ) ) return;

    $cart->add_fee(
        __( 'Cash on Pickup Discount', 'avenda-discount' ),
        -AVENDA_DISCOUNT_AMOUNT,
        false   // false = discount is not taxable
    );
}


/**
 * Returns true when the cart contains at least one qualifying product.
 * If AVENDA_DISCOUNT_PRODUCT_IDS is empty every product qualifies.
 */
function avenda_cart_has_qualifying_products( WC_Cart $cart ): bool {
    $target_ids = (array) AVENDA_DISCOUNT_PRODUCT_IDS;

    if ( empty( $target_ids ) ) return true;

    foreach ( $cart->get_cart() as $item ) {
        $product_id  = (int) ( $item['variation_id'] ?: $item['product_id'] );
        $parent_id   = (int) $item['product_id'];

        if ( in_array( $product_id, $target_ids, true )
          || in_array( $parent_id,  $target_ids, true ) ) {
            return true;
        }
    }

    return false;
}


/**
 * Step 3 — Trigger a cart refresh via JS whenever the customer switches
 *           payment method on the checkout page.
 *           WooCommerce does this natively for most themes, but this
 *           ensures it works even with custom Elementor checkout layouts.
 */
add_action( 'wp_footer', 'avenda_cod_discount_js' );
function avenda_cod_discount_js() {
    if ( ! is_checkout() ) return;
    ?>
    <script>
    (function ($) {
        'use strict';

        function refreshOnPaymentChange() {
            $( 'form.checkout' ).on( 'change', 'input[name="payment_method"]', function () {
                $( 'body' ).trigger( 'update_checkout' );
            } );
        }

        $( document ).ready( refreshOnPaymentChange );
        $( document ).on( 'updated_checkout', refreshOnPaymentChange );
    }( jQuery ));
    </script>
    <?php
}
