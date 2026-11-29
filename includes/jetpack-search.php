<?php
/**
 * Keep bibliography data out of Jetpack Search.
 *
 * Jetpack Search indexes the copy of each post that Jetpack Sync sends to
 * WordPress.com: the raw `post_content` and, when Sync renders it, the
 * `post_content_filtered` that `the_content` produces. Its indexer keeps the
 * text inside `<script>` elements, so the JSON-LD and CSL-JSON that save()
 * writes (and the JSON-LD that includes/json-ld-enrichment.php renders) show
 * up in result excerpts as raw `"author":[{"@type":"Person",...` data, and
 * posts saved before 1.12.0 add their Cite / Export panel's "Cite / Export
 * Copy citation RIS CSL-JSON BibTeX BibLaTeX" labels (#290, upstream
 * Automattic/jetpack#54779).
 *
 * The filters here clean only the post objects Sync is about to queue or
 * send, inside each bibliography block, with the same removals email and
 * feeds get (bibliography_builder_strip_site_only_markup()). The stored post
 * and the rendered page, including the structured data search engines read,
 * are unchanged. Posts already in the index are cleaned the next time Sync
 * sends them: on their next save, or by a full sync of posts, such as
 * `wp jetpack sync start --modules=posts`.
 *
 * Without Jetpack the filters never fire. Return false from
 * `bibliography_builder_clean_jetpack_sync` to send posts unchanged.
 *
 * @package BibliographyBuilder
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Priority of the Jetpack Sync filters below.
 *
 * Jetpack's own callbacks on the same filters run at the default 10 and are
 * where it renders `post_content_filtered` (or, for a full sync, turns post
 * IDs into post objects), so these must run after them.
 */
const BIBLIOGRAPHY_BUILDER_JETPACK_SYNC_PRIORITY = 20;

/**
 * Remove the site-only parts of every bibliography block in some content.
 *
 * Works on raw `post_content` (the saved `<section>` sits between the block's
 * comment delimiters) and on rendered content alike, since both hold the
 * block's `<section class="wp-block-bibliography-builder-bibliography">`.
 * save() never nests a `<section>` in it, so its first `</section>` closes it.
 * Content outside bibliography blocks, including other plugins' scripts, is
 * left alone.
 *
 * @param mixed $content Post content; anything but a string is returned unchanged.
 * @return mixed
 */
function bibliography_builder_strip_bibliography_site_only_markup( $content ) {
	if ( ! is_string( $content ) || false === strpos( $content, 'wp-block-bibliography-builder-bibliography' ) ) {
		return $content;
	}

	$cleaned = preg_replace_callback(
		'#<section\b[^>]*\sclass="(?:[^"]*\s)?wp-block-bibliography-builder-bibliography(?:\s[^"]*)?"[^>]*>'
			. '.*?</section>#s',
		static function ( $block ) {
			return bibliography_builder_strip_site_only_markup( $block[0] );
		},
		$content
	);

	// A regex failure (such as the backtrack limit) returns null: send the
	// content as it was rather than an empty post.
	return is_string( $cleaned ) ? $cleaned : $content;
}

/**
 * Clean one post object that Jetpack Sync is about to queue or send.
 *
 * Returns a clone, so the post Jetpack was handed (the `save_post` object, or
 * a `WP_Post` instance from the object cache during a full sync) is never
 * changed for other code in the same request. Objects without bibliography
 * markup, and Sync's stand-ins for blocked or unregistered post types (which
 * carry no content), are returned as they are.
 *
 * @param mixed $post A post object, or anything else (returned unchanged).
 * @return mixed
 */
function bibliography_builder_jetpack_sync_clean_post( $post ) {
	if ( ! is_object( $post ) ) {
		return $post;
	}

	$changed = array();

	foreach ( array( 'post_content', 'post_content_filtered' ) as $field ) {
		if ( ! isset( $post->$field ) ) {
			continue;
		}

		$cleaned = bibliography_builder_strip_bibliography_site_only_markup( $post->$field );

		if ( $cleaned !== $post->$field ) {
			$changed[ $field ] = $cleaned;
		}
	}

	if ( array() === $changed ) {
		return $post;
	}

	$post = clone $post;

	foreach ( $changed as $field => $value ) {
		$post->$field = $value;
	}

	return $post;
}

/**
 * Clean the post objects in a Jetpack Sync action's arguments.
 *
 * Hooked to three filters, whose arguments hold posts in different places:
 *
 * - `jetpack_sync_before_enqueue_jetpack_sync_save_post`:
 *   `array( $post_id, $post, $update, $previous_state )`;
 * - `jetpack_sync_before_enqueue_jetpack_published_post`:
 *   `array( $post_id, $flags, $post )`;
 * - `jetpack_sync_before_send_jetpack_full_sync_posts`:
 *   `array( $posts, $metadata, $terms, $previous_end )`, where `$posts` is a
 *   list of post objects.
 *
 * Rather than depend on those positions, it cleans every post object among
 * the arguments and in any list among them. Jetpack returns false to drop
 * an action (a blacklisted post type, for one); that, and anything else that
 * is not an array, passes through.
 *
 * @param mixed $args Sync action arguments.
 * @return mixed
 */
function bibliography_builder_jetpack_sync_clean_args( $args ) {
	if ( ! is_array( $args ) ) {
		return $args;
	}

	/**
	 * Filters whether to remove bibliography JSON-LD, CSL-JSON, COinS, and
	 * Cite / Export data from the posts Jetpack Sync sends to Jetpack Search.
	 *
	 * @since 1.23.0
	 *
	 * @param bool $clean Whether to clean synced posts. Default true.
	 */
	if ( ! apply_filters( 'bibliography_builder_clean_jetpack_sync', true ) ) {
		return $args;
	}

	foreach ( $args as $key => $value ) {
		if ( is_object( $value ) ) {
			$args[ $key ] = bibliography_builder_jetpack_sync_clean_post( $value );
		} elseif ( is_array( $value ) ) {
			$args[ $key ] = array_map( 'bibliography_builder_jetpack_sync_clean_post', $value );
		}
	}

	return $args;
}

/**
 * Hook the Jetpack Sync filters.
 *
 * @return void
 */
function bibliography_builder_register_jetpack_sync_filters() {
	foreach (
		array(
			'jetpack_sync_before_enqueue_jetpack_sync_save_post',
			'jetpack_sync_before_enqueue_jetpack_published_post',
			'jetpack_sync_before_send_jetpack_full_sync_posts',
		) as $hook
	) {
		add_filter( $hook, 'bibliography_builder_jetpack_sync_clean_args', BIBLIOGRAPHY_BUILDER_JETPACK_SYNC_PRIORITY );
	}
}

bibliography_builder_register_jetpack_sync_filters();
