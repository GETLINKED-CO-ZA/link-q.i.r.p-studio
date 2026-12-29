# LINK Document Studio

A Vercel-ready starter app for creating LINK quotations, invoices, receipts, agent payout statements, Green Fever worker payout statements and payment reminders. It creates a PDF, emails the client recipients and sends a separate founder copy to `founder@getlinked.co.za`, both with the PDF attached. Sent-document metadata is stored in Vercel Blob.

## Before deploying

You will need:
- A GitHub repository for this app.
- A Vercel project connected to that repository.
- A Brevo API key.
- A Vercel Blob store connected to the Vercel project.

## Vercel environment variables

Add these under Project → Settings → Environment Variables:

- `LINK_STUDIO_PASSWORD`: choose a private password for the studio.
- `BREVO_API_KEY`: your Brevo API key. Keep it here only, never in browser code.
- `BREVO_SENDER_EMAIL`: an authenticated sender address in Brevo, e.g. `office@getlinked.co.za`.
- `BLOB_READ_WRITE_TOKEN`: created when you connect a Vercel Blob store to this project.
- `PAYSTACK_SECRET_KEY`: from Paystack → Settings → API Keys & Webhooks. Test with `sk_test_…` first, then use `sk_live_…`. Adds the Pay button to quotations, invoices and payment reminders. In the same Paystack screen set the Webhook URL to `https://YOUR-SITE/api/pay`.
- After a successful Paystack payment, a receipt is emailed automatically to the client and the founder (the webhook above makes this reliable).
- `PUBLIC_SITE_URL` (optional): your live address, e.g. `https://studio.example.com`. Emails load the logo from here. Without it, the Vercel production address is used.

Redeploy after adding environment variables.

## Deploy

1. Create a new GitHub repository named `link-document-studio`.
2. Upload all files and folders in this package to the repository root.
3. In Vercel choose Add New → Project, import the repository, and deploy.
4. Connect a Blob store in the Vercel project and add the environment variables above.
5. Redeploy, open the Vercel URL and sign in with `LINK_STUDIO_PASSWORD`.

## Important setup notes

- Brevo must have the sender address verified. The app sends the client email(s) as one email and a separate founder email, both with the same PDF attached.
- Enter VAT as a percentage; it is applied after the discount. It is zero unless entered. Confirm VAT registration and invoice requirements before using it for tax invoices.
- The reference logic distinguishes repeat documents for the same client/date with `.2`, `.3`, etc. For production use with several people creating documents simultaneously, a transactional sequence store should replace the current list-based sequence check to prevent rare duplicate-number collisions.
- The register stores sent-document metadata in Blob. The PDF is attached to the emails; this initial version does not retain a second PDF archive in Blob.
- The workbook's three original sheets informed the quotation, invoice and receipt fields and instruction copy. Payout and reminder templates are new layouts because the supplied workbook contains only those three sheets.
- This starter has a single shared password, not individual user accounts or role permissions. Keep the URL and password private.
