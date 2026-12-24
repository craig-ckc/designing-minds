/* -------------------------------------------------------------------------
   Collection Registry — the single source of truth for the admin workspace.

   Each AdminCollection describes a Supabase-backed Collection as Fields +
   sections + list columns. One generic workspace (screens/AdminWorkspace)
   renders all of them; adding a collection means adding an entry here, not
   writing a new page. Vocabulary follows CONTEXT.md: Collection, Field,
   Reference Field, Value List.
   ------------------------------------------------------------------------- */

import type { AdminCollection, AdminRecord, FieldOption } from './types'

/**
 * The publish-workflow status (see cms/publish-state.ts). The editor header
 * owns it — saving always picks one — so it appears in `fields` (for filters
 * and CSV import/export) but in no section.
 */
const STATUS_OPTIONS: FieldOption[] = [
  { label: 'Draft', value: 'draft' },
  { label: 'Queued', value: 'queued' },
  { label: 'Published', value: 'published' },
  { label: 'Archived', value: 'archived' },
]
const STATUS_FIELD = { key: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS } as const
const STATUS_FILTER = { key: 'status', label: 'Status', options: STATUS_OPTIONS }
/** Featured is a toggle, not a status — its own column, never part of the Status cell. */
const FEATURED_COLUMN = { key: 'featured', label: 'Featured', width: '100px', valueType: 'boolean' } as const

const boolOptions = (on: string, off: string): FieldOption[] => [
  { label: on, value: 'true' },
  { label: off, value: 'false' },
]
const literalOptions = (values: string[]): FieldOption[] => values.map((value) => ({ label: value, value }))
/** A physical product charged once per letter of one question's answer (set by “Charge per letter”). */
const perLetterPricing = (record: AdminRecord): boolean => record.productType === 'physical' && record.pricingMode === 'per_character'

/* --------------------------------- Products ---------------------------- */

const products: AdminCollection = {
  id: 'products',
  label: 'Products',
  singular: 'Product',
  group: 'Catalogue',
  titleField: 'title',
  subtitleField: 'productType',
  statusField: 'status',
  searchFields: ['title'],
  filters: [
    { key: 'productType', label: 'Type', options: [{ label: 'Digital download', value: 'digital' }, { label: 'Physical product', value: 'physical' }] },
    { key: 'grade', label: 'Grade', valueList: 'grades' },
    { key: 'term', label: 'Term', valueList: 'terms' },
    { key: 'resourceFormat', label: 'Format', valueList: 'resourceFormats' },
    STATUS_FILTER,
  ],
  fields: [
    { key: 'productType', label: 'Product type', type: 'select', options: [{ label: 'Digital download', value: 'digital' }, { label: 'Physical product', value: 'physical' }], required: true, helpText: 'Choose the kind of product before saving. This choice cannot be changed later.' },
    { key: 'title', label: 'Name', type: 'text', required: true },
    { key: 'slug', label: 'Slug', type: 'slug', required: true, urlPrefix: 'www.designingminds.co.za/shop/' },
    { key: 'shortDescription', label: 'Short description', type: 'textarea' },
    { key: 'fullDescription', label: 'Full description', type: 'richText', helpText: 'Rich text, stored as Markdown and rendered on the product page.' },

    {
      key: 'priceZar', label: 'Price (ZAR)', type: 'number',
      labelFor: (r) => (perLetterPricing(r) ? 'Price per letter (ZAR)' : 'Price (ZAR)'),
      helpTextFor: (r) => {
        if (r.productType !== 'physical') return undefined
        return perLetterPricing(r)
          ? 'Charged once for each letter in the answer to the question with “Charge per letter” turned on.'
          : 'The price of one item. To charge per letter instead, turn on “Charge per letter” on a personalisation question.'
      },
    },
    { key: 'salePriceZar', label: 'Sale price (ZAR)', type: 'number', nullable: true, helpText: 'Leave empty for no sale. Must be lower than the regular price.' },
    { key: 'saleStartsAt', label: 'Sale starts (South African time)', type: 'datetime', timezone: 'Africa/Johannesburg', helpText: 'Optional. Leave empty to start when published.' },
    { key: 'saleEndsAt', label: 'Sale ends (South African time)', type: 'datetime', timezone: 'Africa/Johannesburg', helpText: 'Optional. The regular price returns at this time.' },
    { key: 'sortOrder', label: 'Sort order', type: 'number' },
    STATUS_FIELD,
    { key: 'featured', label: 'Featured', type: 'boolean' },

    { key: 'resourceFormat', label: 'Resource format', type: 'select', valueList: 'resourceFormats', required: true, visibleWhen: (r) => r.productType !== 'physical' },
    { key: 'grade', label: 'Grade', type: 'select', valueList: 'grades', required: true, visibleWhen: (r) => r.productType !== 'physical' },
    { key: 'term', label: 'Term', type: 'select', valueList: 'terms', required: true, visibleWhen: (r) => r.productType !== 'physical' },
    { key: 'year', label: 'Year', type: 'select', valueList: 'years', required: true, visibleWhen: (r) => r.productType !== 'physical' },
    { key: 'marks', label: 'Marks', type: 'number', nullable: true, visibleWhen: (r) => r.productType !== 'physical' },
    { key: 'subjects', label: 'Subject', type: 'multiReference', valueList: 'subjects', required: true, maxSelected: 1, visibleWhen: (r) => r.productType !== 'physical' },
    /* Not placed in any section: "Charge per letter" on a personalisation
       question sets the pricing method, the charged question and its letters. */
    { key: 'pricingMode', label: 'Pricing method', type: 'select', options: [{ label: 'One price per item', value: 'fixed' }, { label: 'Price per letter', value: 'per_character' }], required: true, visibleWhen: (r) => r.productType === 'physical' },
    { key: 'pricingFieldKey', label: 'Personalisation field key', type: 'text', required: true, helpText: 'Must match the key of the text personalization question charged by letter, for example “name”.', visibleWhen: (r) => r.productType === 'physical' && r.pricingMode === 'per_character' },
    { key: 'billableCharacters', label: 'Letters that add to the price', type: 'textarea', required: true, helpText: 'Enter the exact letters that are charged. Other characters remain free.', visibleWhen: (r) => r.productType === 'physical' && r.pricingMode === 'per_character' },
    { key: 'weightGrams', label: 'Weight (grams)', type: 'number', nullable: true, visibleWhen: (r) => r.productType === 'physical' },
    { key: 'lengthMm', label: 'Length (mm)', type: 'number', nullable: true, visibleWhen: (r) => r.productType === 'physical' },
    { key: 'widthMm', label: 'Width (mm)', type: 'number', nullable: true, visibleWhen: (r) => r.productType === 'physical' },
    { key: 'heightMm', label: 'Height (mm)', type: 'number', nullable: true, visibleWhen: (r) => r.productType === 'physical' },
    { key: 'variantOptions', label: 'Product options', type: 'variantOptions', helpText: 'Choices you stock separately, such as Colour or Size.', visibleWhen: (r) => r.productType === 'physical' },
    { key: 'variants', label: 'Variants and stock', type: 'physicalVariants', required: true, visibleWhen: (r) => r.productType === 'physical' },
    { key: 'customizationRules', label: 'Personalisation questions', type: 'customizationRules', visibleWhen: (r) => r.productType === 'physical' },
    { key: 'leadTimeDays', label: 'Made-to-order time (working days)', type: 'number', nullable: true, helpText: 'Shown to shoppers on made-to-order variants, e.g. “ships within 5 working days”. Leave empty to hide.', visibleWhen: (r) => r.productType === 'physical' },
    { key: 'previewTemplate', label: 'Live preview', type: 'select', options: [{ label: 'Letter tiles (clicker keyring)', value: 'letter-tiles' }], allowEmpty: true, emptyLabel: 'No preview', emptyValue: null, helpText: 'Draws the shopper’s text on the product as they type. Letter tiles use the per-letter text question and the colour option.', visibleWhen: (r) => r.productType === 'physical' },

    { key: 'purchasedFiles', label: 'Purchased files', type: 'fileList' },
    { key: 'galleryImages', label: 'Preview images', type: 'imageGallery' },
    { key: 'previewPdfs', label: 'Preview PDF', type: 'previewPdfList' },

    { key: 'faqs', label: 'FAQs referenced by this product', type: 'multiReference', collection: 'faqs', valueKey: 'id' },

    { key: 'seo.title', label: 'Meta title', type: 'text' },
    { key: 'seo.description', label: 'Meta description', type: 'textarea' },
  ],
  sections: [
    { title: 'Basic info', fields: ['productType', 'title', 'slug', 'shortDescription', 'fullDescription'] },
    /* `status` is deliberately absent from every section below: the editor
       header owns it — every save picks one. */
    { title: 'Pricing & visibility', fields: ['priceZar', 'salePriceZar', 'saleStartsAt', 'saleEndsAt', 'sortOrder', 'featured'] },
    { title: 'Product details', fields: ['resourceFormat', 'grade', 'term', 'year', 'marks', 'subjects', 'variantOptions', 'variants', 'customizationRules', 'leadTimeDays', 'previewTemplate', 'weightGrams', 'lengthMm', 'widthMm', 'heightMm'] },
    {
      title: 'Files',
      hint: 'Files buyers receive after purchasing this resource.',
      fields: ['purchasedFiles'],
      visibleWhen: (r) => r.productType !== 'physical',
    },
    {
      title: 'Preview images',
      hint: 'Shown to anyone browsing, after the generated cover. Drag in as many as you like — the first one here is the second thing a shopper sees.',
      fields: ['galleryImages'],
    },
    {
      title: 'Preview PDF',
      hint: 'A free sample anyone can download from the product page — no purchase or sign-in. The section is hidden on the site until a PDF is added here.',
      fields: ['previewPdfs'],
      visibleWhen: (r) => r.productType !== 'physical',
    },
    { title: 'Related FAQs', fields: ['faqs'] },
    { title: 'SEO', fields: ['seo.title', 'seo.description'] },
  ],
  listColumns: [
    { key: 'title', label: 'Title', width: 'minmax(220px, 1.6fr)' },
    { key: 'productType', label: 'Type', width: '140px' },
    { key: 'priceZar', label: 'Price', width: '120px', align: 'right', valueType: 'currency' },
    FEATURED_COLUMN,
    { key: 'publishedAt', label: 'Live since', width: '150px', valueType: 'publishedAt' },
    { key: 'status', label: 'Status', width: '170px', valueType: 'publish' },
  ],
}

/* --------------------------------- Bundles ------------------------------
   A bundle is a priced package of individual resources. Its contents are the
   `includedProductIds` multi-reference and nothing else — there are no
   subject/term rules any more, so what an editor picks here is exactly what a
   buyer gets. Subjects, terms and monetary value are derived from the members
   by the website (see bundleValue), so they are not fields. */

const bundles: AdminCollection = {
  id: 'bundles',
  label: 'Bundles',
  singular: 'Bundle',
  group: 'Catalogue',
  titleField: 'title',
  subtitleField: 'bundleScope',
  statusField: 'status',
  searchFields: ['title'],
  filters: [
    { key: 'grade', label: 'Grade', valueList: 'grades' },
    { key: 'term', label: 'Term', valueList: 'terms' },
    {
      key: 'bundleScope',
      label: 'Scope',
      options: [
        { label: 'Term', value: 'Term' },
        { label: 'Full Year', value: 'Full Year' },
      ],
    },
    STATUS_FILTER,
  ],
  fields: [
    { key: 'title', label: 'Name', type: 'text', required: true },
    { key: 'slug', label: 'Slug', type: 'slug', required: true, urlPrefix: 'www.designingminds.co.za/shop/' },
    { key: 'shortDescription', label: 'Short description', type: 'textarea' },
    { key: 'fullDescription', label: 'Full description', type: 'richText', helpText: 'Rich text, stored as Markdown and rendered on the bundle page.' },

    { key: 'priceZar', label: 'Price (ZAR)', type: 'number' },
    { key: 'salePriceZar', label: 'Sale price (ZAR)', type: 'number', nullable: true, helpText: 'Leave empty for no sale. Must be lower than the regular price.' },
    { key: 'saleStartsAt', label: 'Sale starts (South African time)', type: 'datetime', timezone: 'Africa/Johannesburg', helpText: 'Optional. Leave empty to start when published.' },
    { key: 'saleEndsAt', label: 'Sale ends (South African time)', type: 'datetime', timezone: 'Africa/Johannesburg', helpText: 'Optional. The regular price returns at this time.' },
    { key: 'sortOrder', label: 'Sort order', type: 'number' },
    STATUS_FIELD,
    { key: 'featured', label: 'Featured', type: 'boolean' },

    {
      key: 'bundleScope',
      label: 'Scope',
      type: 'select',
      options: [
        { label: 'Term', value: 'Term' },
        { label: 'Full Year', value: 'Full Year' },
      ],
    },
    { key: 'grade', label: 'Grade', type: 'select', valueList: 'grades', required: true },
    { key: 'term', label: 'Term', type: 'select', valueList: 'terms', required: true },
    { key: 'year', label: 'Year', type: 'select', valueList: 'years', required: true },

    {
      key: 'includedProductIds',
      label: 'Included resources',
      type: 'multiReference',
      collection: 'products',
      valueKey: 'id',
      required: true,
      helpText: 'Exactly what a buyer receives. Price saving, subjects and terms are worked out from these.',
    },

    { key: 'galleryImages', label: 'Preview images', type: 'imageGallery' },
    { key: 'previewPdfs', label: 'Preview PDF', type: 'previewPdfList' },

    { key: 'faqs', label: 'FAQs referenced by this bundle', type: 'multiReference', collection: 'faqs', valueKey: 'id' },

    { key: 'seo.title', label: 'Meta title', type: 'text' },
    { key: 'seo.description', label: 'Meta description', type: 'textarea' },
  ],
  sections: [
    { title: 'Basic info', fields: ['title', 'slug', 'shortDescription', 'fullDescription'] },
    { title: 'Pricing & visibility', fields: ['priceZar', 'salePriceZar', 'saleStartsAt', 'saleEndsAt', 'sortOrder', 'featured'] },
    { title: 'Classification', fields: ['bundleScope', 'grade', 'term', 'year'] },
    { title: 'Contents', hint: 'The resources this bundle unlocks.', fields: ['includedProductIds'] },
    {
      title: 'Preview images',
      hint: 'Shown to anyone browsing, after the generated cover stack. Drag in as many as you like — the first one here is the second thing a shopper sees.',
      fields: ['galleryImages'],
    },
    {
      title: 'Preview PDF',
      hint: 'A free sample anyone can download from the bundle page — no purchase or sign-in. The section is hidden on the site until a PDF is added here.',
      fields: ['previewPdfs'],
    },
    { title: 'Related FAQs', fields: ['faqs'] },
    { title: 'SEO', fields: ['seo.title', 'seo.description'] },
  ],
  listColumns: [
    { key: 'title', label: 'Title', width: 'minmax(220px, 1.6fr)' },
    { key: 'bundleScope', label: 'Scope', width: '130px' },
    { key: 'grade', label: 'Grade', width: '110px' },
    { key: 'term', label: 'Term', width: '110px' },
    { key: 'includedProductIds', label: 'Items', width: '90px', valueType: 'count' },
    { key: 'priceZar', label: 'Price', width: '120px', align: 'right', valueType: 'currency' },
    FEATURED_COLUMN,
    { key: 'publishedAt', label: 'Live since', width: '150px', valueType: 'publishedAt' },
    { key: 'status', label: 'Status', width: '170px', valueType: 'publish' },
  ],
}

/* --------------------------------- Subjects ----------------------------
   Subjects are a Value List (value_lists.subjects), not a Collection. The
   product editor picks them via the `subjects` / `includedSubjects`
   multiReference fields above (valueList: 'subjects'). Edit the list of
   subjects directly in the database, like grades and terms. */

/* ----------------------------------- FAQs ------------------------------ */

const faqs: AdminCollection = {
  id: 'faqs',
  label: 'FAQs',
  singular: 'FAQ',
  group: 'Catalogue',
  titleField: 'question',
  subtitleField: 'category',
  statusField: 'status',
  searchFields: ['question'],
  filters: [
    { key: 'category', label: 'Category' },
    STATUS_FILTER,
  ],
  fields: [
    { key: 'question', label: 'Question', type: 'text', required: true },
    { key: 'answer', label: 'Answer', type: 'textarea', required: true },
    { key: 'category', label: 'Category', type: 'text' },
    { key: 'sortOrder', label: 'Sort order', type: 'number' },
    STATUS_FIELD,
  ],
  sections: [{ title: 'Details', fields: ['question', 'answer', 'category', 'sortOrder'] }],
  listColumns: [
    { key: 'question', label: 'Question', width: 'minmax(280px, 2fr)' },
    { key: 'category', label: 'Category', width: '160px' },
    { key: 'sortOrder', label: 'Order', width: '90px' },
    { key: 'publishedAt', label: 'Live since', width: '150px', valueType: 'publishedAt' },
    { key: 'status', label: 'Status', width: '170px', valueType: 'publish' },
  ],
}

/* ------------------------------- Testimonials -------------------------- */

const testimonials: AdminCollection = {
  id: 'testimonials',
  label: 'Testimonials',
  singular: 'Testimonial',
  group: 'Catalogue',
  titleField: 'customerName',
  subtitleField: 'context',
  statusField: 'status',
  searchFields: ['customerName'],
  filters: [
    STATUS_FILTER,
    { key: 'featured', label: 'Featured', options: boolOptions('Featured', 'Not featured') },
    { key: 'learnerGrade', label: 'Grade', valueList: 'grades' },
  ],
  fields: [
    { key: 'customerName', label: 'Customer display name', type: 'text', required: true },
    { key: 'quote', label: 'Quote', type: 'textarea', required: true },
    { key: 'context', label: 'Context / result', type: 'text' },
    { key: 'learnerGrade', label: 'Learner grade', type: 'select', valueList: 'grades', allowEmpty: true, emptyLabel: 'Not specified', emptyValue: null },
    { key: 'sourceDate', label: 'Source date', type: 'date' },
    { key: 'sortOrder', label: 'Sort order', type: 'number' },
    STATUS_FIELD,
    { key: 'featured', label: 'Featured', type: 'boolean' },
  ],
  sections: [
    { title: 'Details', fields: ['customerName', 'quote', 'context', 'learnerGrade', 'sourceDate', 'sortOrder', 'featured'] },
  ],
  listColumns: [
    { key: 'customerName', label: 'Customer', width: 'minmax(180px, 1fr)' },
    { key: 'quote', label: 'Quote', width: 'minmax(240px, 2fr)' },
    { key: 'learnerGrade', label: 'Grade', width: '110px' },
    FEATURED_COLUMN,
    { key: 'publishedAt', label: 'Live since', width: '150px', valueType: 'publishedAt' },
    { key: 'status', label: 'Status', width: '170px', valueType: 'publish' },
  ],
}

/* ------------------------------ Operations ----------------------------- */
/* Read-only collections. The adapter maps each operational domain record to a
   display-ready AdminRecord (see cms/adapter.ts). */

const orders: AdminCollection = {
  id: 'orders',
  label: 'Orders',
  singular: 'Order',
  group: 'Operations',
  titleField: 'reference',
  subtitleField: 'customerName',
  readOnly: true,
  searchFields: ['reference'],
  filters: [{ key: 'status', label: 'Status', options: literalOptions(['pending', 'paid', 'fulfilled', 'payment_review', 'refunded', 'failed']) }],
  fields: [
    { key: 'reference', label: 'Reference', type: 'readonly' },
    { key: 'status', label: 'Status', type: 'readonly' },
    { key: 'date', label: 'Placed', type: 'readonly' },
    { key: 'customerName', label: 'Customer', type: 'readonly' },
    { key: 'customerEmail', label: 'Email', type: 'readonly' },
    { key: 'totalLabel', label: 'Total', type: 'readonly' },
    { key: 'subtotalLabel', label: 'Subtotal', type: 'readonly' },
    { key: 'couponSummary', label: 'Discount code', type: 'readonly' },
    { key: 'itemsSummary', label: 'Items', type: 'readonly' },
    { key: 'paymentSummary', label: 'Payment', type: 'readonly' },
  ],
  sections: [
    { title: 'Order', fields: ['reference', 'status', 'date', 'customerName', 'customerEmail', 'subtotalLabel', 'couponSummary', 'totalLabel'] },
    { title: 'Items', fields: ['itemsSummary'] },
    { title: 'Payment', fields: ['paymentSummary'] },
  ],
  listColumns: [
    { key: 'reference', label: 'Reference', width: 'minmax(140px, 1fr)' },
    { key: 'customerName', label: 'Customer', width: 'minmax(200px, 1.4fr)' },
    { key: 'date', label: 'Date', width: '120px' },
    { key: 'itemCount', label: 'Items', width: '80px' },
    { key: 'status', label: 'Status', width: '130px', valueType: 'orderStatus' },
    { key: 'total', label: 'Total', width: '120px', align: 'right', valueType: 'currency' },
  ],
}

const customers: AdminCollection = {
  id: 'customers',
  label: 'Customers',
  singular: 'Customer',
  group: 'Operations',
  titleField: 'name',
  subtitleField: 'email',
  readOnly: true,
  searchFields: ['name'],
  fields: [
    { key: 'name', label: 'Name', type: 'readonly' },
    { key: 'email', label: 'Email', type: 'readonly' },
    { key: 'joined', label: 'Joined', type: 'readonly' },
    { key: 'orderCount', label: 'Orders', type: 'readonly' },
    { key: 'ltvLabel', label: 'Lifetime value', type: 'readonly' },
  ],
  sections: [{ title: 'Account', fields: ['name', 'email', 'joined', 'orderCount', 'ltvLabel'] }],
  listColumns: [
    { key: 'name', label: 'Name', width: 'minmax(200px, 1.4fr)' },
    { key: 'email', label: 'Email', width: 'minmax(240px, 2fr)' },
    { key: 'joined', label: 'Joined', width: '120px' },
    { key: 'orderCount', label: 'Orders', width: '90px' },
    { key: 'ltv', label: 'Lifetime value', width: '150px', align: 'right', valueType: 'currency' },
  ],
}

const payments: AdminCollection = {
  id: 'payments',
  label: 'Payments',
  singular: 'Payment',
  group: 'Operations',
  titleField: 'reference',
  subtitleField: 'provider',
  readOnly: true,
  searchFields: ['reference'],
  filters: [
    { key: 'status', label: 'Status', options: literalOptions(['pending', 'succeeded', 'failed', 'refunded']) },
    { key: 'provider', label: 'Provider' },
  ],
  fields: [
    { key: 'reference', label: 'Reference', type: 'readonly' },
    { key: 'orderReference', label: 'Order', type: 'readonly' },
    { key: 'provider', label: 'Provider', type: 'readonly' },
    { key: 'date', label: 'Created', type: 'readonly' },
    { key: 'status', label: 'Status', type: 'readonly' },
    { key: 'amountLabel', label: 'Amount', type: 'readonly' },
  ],
  sections: [{ title: 'Payment', fields: ['reference', 'orderReference', 'provider', 'date', 'status', 'amountLabel'] }],
  listColumns: [
    { key: 'reference', label: 'Reference', width: 'minmax(160px, 1fr)' },
    { key: 'orderReference', label: 'Order', width: 'minmax(160px, 1.2fr)' },
    { key: 'provider', label: 'Provider', width: '140px' },
    { key: 'date', label: 'Date', width: '120px' },
    { key: 'status', label: 'Status', width: '120px', valueType: 'paymentStatus' },
    { key: 'amount', label: 'Amount', width: '130px', align: 'right', valueType: 'currency' },
  ],
}

/* ----------------------------- Submissions ----------------------------- */
/* Read-only public form submissions. Stable columns show in the list; the
   variable submitted fields render from the JSONB `data` bag via the keyValue
   field, so new form fields appear with no config change. */

const formContact: AdminCollection = {
  id: 'formContact',
  label: 'Contact submissions',
  singular: 'Contact submission',
  group: 'Submissions',
  titleField: 'email',
  subtitleField: 'name',
  readOnly: true,
  searchFields: ['email'],
  fields: [
    { key: 'name', label: 'Name', type: 'readonly' },
    { key: 'email', label: 'Email', type: 'readonly' },
    { key: 'date', label: 'Received', type: 'readonly' },
    { key: 'sourceUrl', label: 'Submitted from', type: 'readonly' },
    { key: 'data', label: 'Message & fields', type: 'keyValue' },
  ],
  sections: [
    { title: 'Submission', fields: ['name', 'email', 'date', 'sourceUrl'] },
    { title: 'Details', fields: ['data'] },
  ],
  listColumns: [
    { key: 'email', label: 'Email', width: 'minmax(240px, 2fr)' },
    { key: 'name', label: 'Name', width: 'minmax(180px, 1.2fr)' },
    { key: 'date', label: 'Received', width: '130px' },
  ],
}

const formNewsletter: AdminCollection = {
  id: 'formNewsletter',
  label: 'Newsletter signups',
  singular: 'Newsletter signup',
  group: 'Submissions',
  titleField: 'email',
  subtitleField: 'date',
  readOnly: true,
  searchFields: ['email'],
  fields: [
    { key: 'email', label: 'Email', type: 'readonly' },
    { key: 'date', label: 'Signed up', type: 'readonly' },
    { key: 'sourceUrl', label: 'Submitted from', type: 'readonly' },
    { key: 'data', label: 'Fields', type: 'keyValue' },
  ],
  sections: [
    { title: 'Signup', fields: ['email', 'date', 'sourceUrl'] },
    { title: 'Details', fields: ['data'] },
  ],
  listColumns: [
    { key: 'email', label: 'Email', width: 'minmax(260px, 2fr)' },
    { key: 'date', label: 'Signed up', width: '140px' },
  ],
}

const coupons: AdminCollection = {
  id: 'coupons', label: 'Discount codes', singular: 'Discount code', group: 'Promotions',
  titleField: 'code', searchFields: ['code'],
  filters: [{ key: 'enabled', label: 'Enabled', options: boolOptions('Enabled', 'Disabled') }],
  fields: [
    { key: 'code', label: 'Code', type: 'text', required: true, helpText: 'Letters, numbers, underscores and hyphens. Codes ignore letter case. Each customer can use a code once.' },
    { key: 'discountType', label: 'Discount type', type: 'select', options: [{ label: 'Percentage', value: 'percentage' }, { label: 'Fixed amount (ZAR)', value: 'fixed' }], required: true },
    { key: 'value', label: 'Discount value', type: 'number', required: true, helpText: 'Percentage (up to 100) or rand amount. Orders must retain a positive payment total.' },
    { key: 'enabled', label: 'Enabled', type: 'boolean', helpText: 'Changes take effect when saved. Disable old codes to retain their usage history.' },
    { key: 'allowSaleItems', label: 'Allow on sale items', type: 'boolean', helpText: 'Off: only regular-price items get the code discount. On: sale items get the extra discount too.' },
    { key: 'startsAt', label: 'Starts (South African time)', type: 'datetime', timezone: 'Africa/Johannesburg' },
    { key: 'expiresAt', label: 'Expires (South African time)', type: 'datetime', timezone: 'Africa/Johannesburg', helpText: 'Optional. New checkouts cannot use the code at or after this time.' },
  ],
  sections: [{ title: 'Discount code', fields: ['code','discountType','value','enabled','allowSaleItems','startsAt','expiresAt'] }],
  listColumns: [
    { key: 'code', label: 'Code', width: 'minmax(180px, 1fr)' },
    { key: 'discountType', label: 'Type', width: '130px' },
    { key: 'value', label: 'Value', width: '100px' },
    { key: 'enabled', label: 'Enabled', width: '100px', valueType: 'boolean' },
    { key: 'allowSaleItems', label: 'Sale items', width: '100px', valueType: 'boolean' },
    { key: 'expiresAt', label: 'Expires (UTC)', width: '200px' },
  ],
}

export const collectionRegistry: AdminCollection[] = [
  products,
  bundles,
  coupons,
  faqs,
  testimonials,
  orders,
  customers,
  payments,
  formContact,
  formNewsletter,
]

export function getCollection(id: string | undefined): AdminCollection | undefined {
  return collectionRegistry.find((collection) => collection.id === id)
}

export type CollectionGroup = { group: string; collections: AdminCollection[] }

export const collectionGroups: CollectionGroup[] = collectionRegistry.reduce<CollectionGroup[]>((groups, collection) => {
  const existing = groups.find((entry) => entry.group === collection.group)
  if (existing) existing.collections.push(collection)
  else groups.push({ group: collection.group, collections: [collection] })
  return groups
}, [])
