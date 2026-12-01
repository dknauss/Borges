const fs = require( 'fs' );
const path = require( 'path' );

const {
	extractChangelogSection,
} = require( '../scripts/extract-changelog-section' );

const rootDir = path.resolve( __dirname, '..' );

describe( 'release workflows', () => {
	test( 'release workflow dispatches the WordPress.org deploy workflow on the release tag', () => {
		const releaseWorkflow = fs.readFileSync(
			path.join( rootDir, '.github/workflows/release.yml' ),
			'utf8'
		);

		expect( releaseWorkflow ).toMatch( /actions:\s+write/u );
		expect( releaseWorkflow ).toContain(
			'gh workflow run wp-deploy.yml --ref "$RELEASE_TAG"'
		);
	} );

	test( 'release workflow runs on a tag, a version bump on main, or by hand', () => {
		const releaseWorkflow = fs.readFileSync(
			path.join( rootDir, '.github/workflows/release.yml' ),
			'utf8'
		);

		expect( releaseWorkflow ).toMatch( /tags:\s+- 'v\*'/u );
		expect( releaseWorkflow ).toMatch(
			/branches:\s+- main\s+paths:\s+- 'bibliography-builder\.php'/u
		);
		expect( releaseWorkflow ).toContain( 'workflow_dispatch:' );
		// An existing release is left alone, so re-runs and unrelated edits
		// to the main file are no-ops.
		expect( releaseWorkflow ).toContain( 'gh release view "v${version}"' );
		expect( releaseWorkflow ).toContain(
			'tag_name: ${{ steps.version.outputs.tag }}'
		);
	} );

	test( 'tag release workflow publishes the CHANGELOG section as the release body', () => {
		const releaseWorkflow = fs.readFileSync(
			path.join( rootDir, '.github/workflows/release.yml' ),
			'utf8'
		);

		expect( releaseWorkflow ).toContain(
			'node scripts/extract-changelog-section.js "$RELEASE_TAG" > output/release/release-notes.md'
		);
		expect( releaseWorkflow ).toContain(
			'body_path: output/release/release-notes.md'
		);
		// The PR list still follows the CHANGELOG section.
		expect( releaseWorkflow ).toContain( 'generate_release_notes: true' );
		// Notes are extracted after packaging (which recreates output/release)
		// and before the release is published.
		const extract = releaseWorkflow.indexOf(
			'Extract release notes from CHANGELOG'
		);
		expect( extract ).toBeGreaterThan(
			releaseWorkflow.indexOf( 'Package release zip' )
		);
		expect( extract ).toBeLessThan(
			releaseWorkflow.indexOf( 'Create GitHub Release' )
		);
	} );

	test( 'WordPress.org deploy workflow remains manually dispatchable', () => {
		const deployWorkflow = fs.readFileSync(
			path.join( rootDir, '.github/workflows/wp-deploy.yml' ),
			'utf8'
		);

		expect( deployWorkflow ).toContain( 'workflow_dispatch:' );
		expect( deployWorkflow ).toContain(
			'10up/action-wordpress-plugin-deploy@stable'
		);
	} );

	describe( 'extractChangelogSection', () => {
		const changelog = [
			'# Changelog',
			'',
			'## [Unreleased]',
			'',
			'## 1.3.0 (2026-02-03)',
			'',
			'- Written by changesets.',
			'',
			'## [1.2.0] - 2026-01-02',
			'',
			'### Added',
			'',
			'- New thing.',
			'',
			'',
			'',
			'### Fixed',
			'',
			'- Old bug.',
			'',
			'## [1.1.0] - 2025-12-01',
			'',
			'- Earlier.',
			'',
		].join( '\n' );

		test( "returns one version's entries, by version or tag name", () => {
			const expected =
				'### Added\n\n- New thing.\n\n### Fixed\n\n- Old bug.';

			expect( extractChangelogSection( changelog, '1.2.0' ) ).toBe(
				expected
			);
			expect( extractChangelogSection( changelog, 'v1.2.0' ) ).toBe(
				expected
			);
			expect( extractChangelogSection( changelog, 'v1.1.0' ) ).toBe(
				'- Earlier.'
			);
			expect( extractChangelogSection( changelog, 'v1.3.0' ) ).toBe(
				'- Written by changesets.'
			);
		} );

		test( 'returns null for a missing or empty section', () => {
			expect( extractChangelogSection( changelog, 'v9.9.9' ) ).toBeNull();
			expect(
				extractChangelogSection( changelog, 'Unreleased' )
			).toBeNull();
			// "1.2" must not match "1.2.0".
			expect( extractChangelogSection( changelog, '1.2' ) ).toBeNull();
		} );

		test( 'finds the current release in the real CHANGELOG', () => {
			const { version } = require( '../package.json' );
			const real = fs.readFileSync(
				path.join( rootDir, 'CHANGELOG.md' ),
				'utf8'
			);

			expect( extractChangelogSection( real, `v${ version }` ) ).toMatch(
				/^(### |- )/
			);
		} );
	} );
} );
