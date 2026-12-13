# Indian Tin Works — Quotation & Tax Invoice Desk

A Next.js + MongoDB starter app for creating, saving, reopening, and printing ITW quotations and GST tax invoices.

## Features
- Separate quotation and tax-invoice workflows
- ITW navy/orange branding, company header/footer, logo and faint watermark
- A4 print layout (browser Print → Save as PDF)
- Customer billing/site details, HSN/SAC, quantity, unit, rate and line totals
- Configurable GST rate and intra-state CGST+SGST / inter-state IGST
- Packing/carting, discount, amount-in-words and editable terms
- MongoDB persistence, document history, reopen saved documents
- Convert a quotation draft into an invoice draft (assign a fresh invoice number)

## Run locally
1. Install Node.js 20.9+ and MongoDB Atlas/local MongoDB.
2. `npm install`
3. Copy `.env.example` to `.env.local` and set `MONGODB_URI`.
4. `npm run dev` and open http://localhost:3000.
5. For production: `npm run build && npm start`.

## Important setup before issuing real documents
- Confirm the registered business address, phone numbers, email, bank account and IFSC before production use. The starter uses the details found in the previous ITW quotation/bill sample.
- Confirm HSN/SAC codes and applicable GST rates for each product/service with your accountant. The app lets you select 0/5/12/18/28% but does not determine tax classification.
- Confirm invoice numbering policy and fiscal-year sequence. The app intentionally asks the operator to enter document numbers rather than silently generating statutory numbers.
- This starter has no login/role-based access yet. Add authentication and backups before exposing it publicly. Restrict MongoDB network access and never commit `.env.local`.
- Review terms, place-of-supply rules, e-invoicing/e-way bill applicability, and statutory invoice fields with your GST professional.

## API
- `GET /api/documents?type=quotation|invoice`
- `POST /api/documents`
- `GET /api/documents/:id`
- `PUT /api/documents/:id`
- `DELETE /api/documents/:id`

## Data model
Each document stores its type, number, dates, customer details, line items, GST treatment, calculated totals, terms, notes and timestamps. MongoDB unique index prevents duplicate document numbers within the same document type.
