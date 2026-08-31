/** @import * as AST from 'estree' */
/** @import { CompileError, CodeMapping, VolarMappingsResult } from '@tsrx/core/types' */

/**
 * @typedef {object} NativeTypecheckMapping
 * @property {number} sourceStart
 * @property {number} generatedStart
 * @property {number} sourceLength
 * @property {number} generatedLength
 */

/**
 * @typedef {object} NativeEmbeddedRegion
 * @property {'css' | 'script'} kind
 * @property {number} start
 * @property {number} end
 * @property {string} content
 */

/**
 * @typedef {object} NativeTypecheckProjection
 * @property {string} code
 * @property {NativeTypecheckMapping[]} mappings
 * @property {NativeEmbeddedRegion[]} embeddedRegions
 */

const mapping_data = {
	verification: true,
	completion: true,
	semantic: true,
	navigation: true,
	structure: true,
	format: false,
};

/**
 * @param {(source: string, options: { filename: string }) => NativeTypecheckProjection} project
 * @param {string} source
 * @param {string} filename
 * @param {AST.Program} source_ast
 * @param {CompileError[]} errors
 * @returns {VolarMappingsResult | null}
 */
export function try_native_volar_mappings(project, source, filename, source_ast, errors) {
	try {
		return create_native_volar_mappings(project(source, { filename }), source_ast, errors);
	} catch {
		return null;
	}
}

/**
 * Adapt compiler-owned exact TSRX ranges to Volar's virtual-code contract.
 *
 * @param {NativeTypecheckProjection} projection
 * @param {AST.Program} source_ast
 * @param {CompileError[]} errors
 * @returns {VolarMappingsResult}
 */
export function create_native_volar_mappings(projection, source_ast, errors) {
	/** @type {CodeMapping[]} */
	const mappings = projection.mappings.map((mapping) => ({
		sourceOffsets: [mapping.sourceStart],
		generatedOffsets: [mapping.generatedStart],
		lengths: [mapping.sourceLength],
		generatedLengths: [mapping.generatedLength],
		data: {
			...mapping_data,
			customData: {},
		},
	}));

	/** @type {CodeMapping[]} */
	const cssMappings = [];
	/** @type {CodeMapping[]} */
	const scriptMappings = [];
	const ordinals = { css: 0, script: 0 };
	for (const region of projection.embeddedRegions) {
		const mapping = {
			sourceOffsets: [region.start],
			generatedOffsets: [0],
			lengths: [region.end - region.start],
			generatedLengths: [region.content.length],
			data: {
				...mapping_data,
				customData: {
					embeddedId: `${region.kind}_${ordinals[region.kind]++}`,
					content: region.content,
				},
			},
		};
		(region.kind === 'css' ? cssMappings : scriptMappings).push(mapping);
	}

	return {
		code: projection.code,
		mappings,
		cssMappings,
		scriptMappings,
		errors,
		sourceAst: source_ast,
	};
}
