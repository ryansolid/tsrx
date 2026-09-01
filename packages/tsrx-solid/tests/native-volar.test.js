import { describe, expect, it } from 'vitest';
import { create_native_volar_mappings, try_native_volar_mappings } from '../src/native-volar.js';
import { compile_to_volar_mappings_with_projector } from '../src/native-volar-entry.js';

describe('@tsrx/solid native Volar adapter', () => {
	it('preserves exact compiler mappings and authored embeds', () => {
		const sourceAst = /** @type {import('estree').Program} */ ({
			type: 'Program',
			sourceType: 'module',
			body: [],
		});
		const errors = [];
		const result = create_native_volar_mappings(
			{
				code: 'const value = row.name;',
				mappings: [
					{
						sourceStart: 6,
						generatedStart: 6,
						sourceLength: 5,
						generatedLength: 5,
					},
				],
				embeddedRegions: [
					{ kind: 'css', start: 30, end: 42, content: '.a {color:red}' },
					{ kind: 'script', start: 60, end: 66, content: 'x += 1' },
				],
			},
			sourceAst,
			errors,
		);

		expect(result.mappings).toEqual([
			{
				sourceOffsets: [6],
				generatedOffsets: [6],
				lengths: [5],
				generatedLengths: [5],
				data: {
					verification: true,
					completion: true,
					semantic: true,
					navigation: true,
					structure: true,
					format: false,
					customData: {},
				},
			},
		]);
		expect(result.cssMappings[0].data.customData).toEqual({
			embeddedId: 'css_0',
			content: '.a {color:red}',
		});
		expect(result.scriptMappings[0].data.customData).toEqual({
			embeddedId: 'script_0',
			content: 'x += 1',
		});
		expect(result.sourceAst).toBe(sourceAst);
		expect(result.errors).toBe(errors);
	});

	it('falls back when the native frontend does not accept an editor snapshot', () => {
		const sourceAst = /** @type {import('estree').Program} */ ({
			type: 'Program',
			sourceType: 'module',
			body: [],
		});
		expect(
			try_native_volar_mappings(
				() => {
					throw new Error('incomplete source');
				},
				'function App() @{',
				'App.tsrx',
				sourceAst,
				[],
			),
		).toBeNull();
	});

	it('uses compiler-owned TSX for complete documents and keeps the parser AST', () => {
		const source = `export function App() @{
			<div>{'hello'}</div>
		}`;
		const app = source.indexOf('App');
		const generated = `export function App() {
			return <div>{'hello'}</div>;
		}`;
		const generatedApp = generated.indexOf('App');
		let filename = '';
		const result = compile_to_volar_mappings_with_projector(
			source,
			'App.tsrx',
			{ loose: true },
			(code, options) => {
				expect(code).toBe(source);
				filename = options.filename;
				return {
					code: generated,
					mappings: [
						{
							sourceStart: app,
							generatedStart: generatedApp,
							sourceLength: 3,
							generatedLength: 3,
						},
					],
					embeddedRegions: [],
				};
			},
		);

		expect(filename).toBe('App.tsrx');
		expect(result.code).toBe(generated);
		expect(result.mappings[0]).toMatchObject({
			sourceOffsets: [app],
			generatedOffsets: [generatedApp],
		});
		expect(result.sourceAst.type).toBe('Program');
	});

	it('uses recovered compiler-owned TSX while retaining editor parse diagnostics', () => {
		const source = 'export function App() @{';
		const generated = 'export function App() {\nreturn null;\n}';
		const result = compile_to_volar_mappings_with_projector(
			source,
			'App.tsrx',
			{ loose: true },
			() => ({
				code: generated,
				mappings: [
					{
						sourceStart: source.indexOf('App'),
						generatedStart: generated.indexOf('App'),
						sourceLength: 3,
						generatedLength: 3,
					},
				],
				embeddedRegions: [],
			}),
		);

		expect(result.code).toBe(generated);
		expect(result.errors.length).toBeGreaterThan(0);
		expect(result.sourceAst.type).toBe('Program');
	});

	it('retains the established projection when native compilation fails', () => {
		const source = `export function App() @{
			<div>{'hello'}</div>
		}`;
		const result = compile_to_volar_mappings_with_projector(
			source,
			'App.tsrx',
			{ loose: true },
			() => {
				throw new Error('unsupported editor snapshot');
			},
		);

		expect(result.code).toContain('function App');
		expect(result.mappings.length).toBeGreaterThan(0);
		expect(result.sourceAst.type).toBe('Program');
	});
});
