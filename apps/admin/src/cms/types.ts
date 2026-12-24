/* -------------------------------------------------------------------------
   CMS workspace config model.

   Mirrors the Three Acts CMS mental model (apps/cms): a single Collection
   Registry describes every editable Collection as a set of Fields + list
   columns, and one generic FieldControl/RecordEditor renders any of them.

   Adapted for Designing Minds: a record is the existing typed domain object
   (Product / FAQ / …) addressed by field.key — not a generic values bag —
   so the typed @designing-minds/cms repository and its snapshot mutators are
   reused unchanged. See cms/adapter.ts.
   ------------------------------------------------------------------------- */

import type { ValueLists } from '@designing-minds/cms'

/** A CMS record as the workspace sees it: a plain object keyed by field.key. */
export type AdminRecord = Record<string, unknown> & { id: string }

/** Sidebar grouping for collections. */
export type CollectionGroupName = 'Catalogue' | 'Promotions' | 'Operations' | 'Submissions'

/* --------------------------------- Fields ------------------------------ */

export type FieldType =
  | 'text'
  | 'textarea'
  | 'richText'
  | 'number'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'readonly'
  | 'keyValue'
  | 'slug'
  | 'select'
  | 'reference'
  | 'multiReference'
  | 'fileList'
  | 'imageGallery'
  | 'previewPdfList'
  | 'customizationRules'
  | 'physicalVariants'
  | 'variantOptions'

/** Collections that a Reference Field can point at. */
export type ReferenceCollection = 'faqs' | 'products'

/** Where a select's options come from: a static list or a Value List. */
export type SelectSource =
  | { options: { label: string; value: string }[] }
  | { valueList: keyof ValueLists }

/** Where a Reference Field's options come from: another Collection or a Value List. */
export type ReferenceSource =
  | { collection: ReferenceCollection; valueKey: 'slug' | 'id'; filter?: (option: AdminRecord) => boolean }
  | { valueList: keyof ValueLists }

type FieldBase = {
  /** Dotted keys (e.g. `seo.title`) are supported for nested values. */
  key: string
  label: string
  required?: boolean
  helpText?: string
  /** Per-record caption, e.g. "Price per letter (ZAR)" once a question charges per letter. */
  labelFor?: (record: AdminRecord) => string
  /** Per-record help text, used instead of `helpText`; returning undefined shows none. */
  helpTextFor?: (record: AdminRecord) => string | undefined
  /** Hide the field unless the predicate passes (conditional fields/sections). */
  visibleWhen?: (record: AdminRecord) => boolean
}

export type PrimitiveField = FieldBase & {
  /** richText edits as WYSIWYG but stores a Markdown string.
   *  keyValue renders an object (e.g. a JSONB bag) as read-only label/value rows. */
  type: 'text' | 'textarea' | 'richText' | 'number' | 'boolean' | 'date' | 'datetime' | 'readonly' | 'keyValue'
  /** number only: an empty input stores null instead of 0 (e.g. marks). */
  nullable?: boolean
  /** Schedule inputs use explicit South African time. */
  timezone?: 'Africa/Johannesburg'
}

export type SlugField = FieldBase & {
  type: 'slug'
  /** Shown under the input as a live URL preview, e.g. `www.designingminds.co.za/shop/`. */
  urlPrefix?: string
}

/** Optional "no value" choice for non-required selects (e.g. learner grade). */
type SelectExtras = { allowEmpty?: boolean; emptyLabel?: string; emptyValue?: string | null }

export type SelectField = FieldBase & { type: 'select' } & SelectSource & SelectExtras

export type SingleReferenceField = FieldBase & { type: 'reference' } & ReferenceSource
export type MultiReferenceField = FieldBase & { type: 'multiReference'; maxSelected?: number } & ReferenceSource
export type ReferenceField = SingleReferenceField | MultiReferenceField

export type FileListField = FieldBase & { type: 'fileList' }

/**
 * A gallery of images stored on the record, in the order a visitor sees them.
 * The plural counterpart to `fileList`: that field holds one paid artefact,
 * this one holds as many public preview images as an editor wants.
 */
export type ImageGalleryField = FieldBase & { type: 'imageGallery' }

/**
 * The one free, publicly downloadable PDF preview a Product or Bundle offers.
 * Stored as an array on the record (`previewPdfs`) so a future plural preview
 * offering is a UI change, not a migration — but this field renders exactly
 * one slot, the same single-slot shape as `fileList`.
 */
export type PreviewPdfListField = FieldBase & { type: 'previewPdfList' }

/** Structured physical product forms; these persist the commerce JSON shapes. */
export type PhysicalField = FieldBase & { type: 'customizationRules' | 'physicalVariants' | 'variantOptions' }

export type AdminField =
  | PrimitiveField
  | SlugField
  | SelectField
  | ReferenceField
  | FileListField
  | ImageGalleryField
  | PreviewPdfListField
  | PhysicalField

/* ------------------------------ List columns --------------------------- */

export type ListValueType =
  | 'text'
  | 'currency'
  | 'date'
  /** Publish state: the record's status combined with whether the site is current. */
  | 'publish'
  /** When the record's live copy last changed. */
  | 'publishedAt'
  | 'visibility'
  /** A toggle field, shown as Yes / No. */
  | 'boolean'
  | 'orderStatus'
  | 'paymentStatus'
  | 'count'

export type ListColumn = {
  key: string
  label: string
  /**
   * Column sizing. `minmax(220px, 1.4fr)` sets a minimum and lets the column
   * share out remaining space; a plain value (`140px`) is a fixed width.
   */
  width?: string
  align?: 'left' | 'right'
  valueType?: ListValueType
}

/* -------------------------------- Filters ------------------------------ */

/**
 * A facet in the list Filter popover. Values within a facet are OR-ed;
 * facets are AND-ed. Record values are matched by `String(value)`, so boolean
 * facets use 'true'/'false' option values.
 */
export type CollectionFilter = {
  /** Record key the facet filters on (dotted keys supported). */
  key: string
  label: string
  /** Fixed options (e.g. Published/Draft for booleans). */
  options?: FieldOption[]
  /** Options from a Value List. */
  valueList?: keyof ValueLists
  /* When neither is given, distinct values are derived from the records. */
}

/* ------------------------------ Collections ---------------------------- */

export type EditorSection = {
  title: string
  /** Field keys, in render order. */
  fields: string[]
  visibleWhen?: (record: AdminRecord) => boolean
  /** Short explanation under the title (e.g. why a conditional section is showing). */
  hint?: string
}

export type AdminCollection = {
  id: string
  label: string
  /** Singular noun for "New …" actions and messages. */
  singular: string
  group: CollectionGroupName
  /** Field key used as the record's primary label. */
  titleField: string
  /** Field key shown as the secondary label in the record list pane. */
  subtitleField?: string
  /**
   * Field holding the publish-workflow status (draft / queued / published /
   * archived — see cms/publish-state.ts). Collections with one save through
   * the header's status choices instead of a plain Save.
   */
  statusField?: string
  /** Read-only collections (operations) have no create/save/upload. */
  readOnly?: boolean
  /** Field keys searched by the toolbar search box. */
  searchFields: string[]
  /** Facets offered by the list Filter popover. */
  filters?: CollectionFilter[]
  fields: AdminField[]
  sections: EditorSection[]
  listColumns: ListColumn[]
}

/* ----------------------------- Field context --------------------------- */

export type FieldOption = { label: string; value: string }

/** Runtime data the generic FieldControl needs to resolve dynamic options. */
export type FieldContext = {
  commerceReady?: boolean
  valueLists: ValueLists
  optionsForSelect: (field: SelectField) => FieldOption[]
  optionsForReference: (field: ReferenceField) => FieldOption[]
}
