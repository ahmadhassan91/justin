# MortgageOps AI — AI Mortgage Operations POC

> Intelligent visibility, workflow automation, and AI assistance across the mortgage pipeline.

MortgageOps AI is a role-aware mortgage operations workspace designed to demonstrate a modular AI-enabled mortgage operations layer. It uses synthetic borrower data and simulates deterministic AI triage insights (detecting stagnant files, summarizing complex files, drafting communications, and assisting human compliance audits).

---

## ⚠️ Safety and Product Disclaimer

**Demo Environment · Synthetic Data Only**  
This application uses synthetic data. The POS provides illustrative amounts and sample pre-approval documents without making credit, compliance, pricing, or underwriting decisions. AI components are designed solely to assist human decision-making, and all operations require human verification.

---

## 🚀 Quick Start (Local Setup)

To launch the project locally, ensure you have Node.js 22.13 or newer installed:

```bash
# 1. Install project dependencies
npm install --legacy-peer-deps

# 2. Run the development server
npm run dev
```

Open [the POS demo](http://localhost:3000/demo) for the referral and pre-approval walkthrough. The earlier internal role selector is available under [Operations demo](http://localhost:3000/operations-demo).

---

## Mortgage POS demo

Run the POS with Node.js 22.13 or newer. It uses the built-in SQLite module for demo records. Open [the POS](http://localhost:3000/pos) directly or use the main demo link. Use the language selector to try the English, Spanish, and Portuguese referral and borrower flow. Sample letters are available in all three languages.

1. Create a realtor or builder referral in a demo region. Open the borrower invitation. Keep the sample investment figures and confirm available closing funds to generate a sample PDF.
2. Open the builder view to check the status and sample letter. Open the borrower invitation to link another partner and try the chatbot. In borrower communications, grant or revoke the realtor's conversation access.
3. Open **Team workspace** as a regional manager. Create fictional realtor and builder accounts in your region. Follow an account link to track its own referrals and create a referral linked to another builder in the same region.
4. Open a loan officer workspace for that region, select the sample pre-approved referral and progress it through contract ready, under contract, processing, and closed. The timeline records simulated CRM, notification, and servicing events. The borrower can refresh to see the milestones.
5. Open the administrator workspace to change illustrative product rules. New investment submissions use the saved rules. A primary residence, a credit-review case, or an alternate loan product shows the standard Blend path.

The app saves synthetic cases, account links, quotes, communications, and milestone history in a local SQLite database. Use `MORTGAGE_POS_DB` to set another file. A mobile browser can use the responsive POS and its web app manifest. All workspaces require a network connection. The prototype uses role-specific demo links and does not run account identity verification.

### Hosted POS on Netlify

Netlify deploys use the project's Netlify Database connection, supplied at runtime as `NETLIFY_DB_URL`. Netlify provisions and migrates the database on deployment using the migration under `netlify/database/migrations`. The hosted demo stores synthetic records only. Local development continues to use SQLite and does not copy its data into the hosted environment.

### Production inputs

| Area | Required inputs |
| --- | --- |
| Lending and branding | Approved Signature Expanded product matrix and rules, approved letter and disclosure wording, and reviewed Spanish and Portuguese content. The marketing attachments describe approval procedures. |
| Identities and storage | CrossCountry identity provider, approved regional permission and consent policy, managed database, audit retention, and access revocation. |
| Integrations | Approved Blend and servicing URLs can be passed through environment variables. Live Encompass, Cube CRM, WhatsApp, email, and builder platform access require credentials, contracts, and integration specifications. The demo records examples in its local activity log. |
| Future delivery | Confirm native app plans, additional loan products, and servicing/payment capabilities. The demo provides a responsive web app and servicing link preview. |

---

## 🛠️ Data & Architecture Notes

- **Repository Abstraction**: The frontend calls a `MortgageRepository` interface (`src/lib/data/repository.ts`) with a pluggable architecture. The default is `DATA_MODE=mock` which runs fully in-memory, storing mutated tasks, stage changes, and audit events in Node globals/localStorage.
- **Mock AI Service**: The `AIService` (`src/lib/ai/mock-ai-service.ts`) uses mock rules engine matching to produce deterministic, realistic summaries, next-best-action alerts, and drafted emails. No third-party AI keys (OpenAI/Anthropic) are required to run this POC.
- **Role Context**: User role state is persisted globally (`src/context/RoleContext.tsx`) and synced to URL parameters (`?role=management`) to dynamically configure component visibility.

### Configuration (`.env.example`)
To configure environments, copy and populate details:
```env
DATA_MODE=mock
NEXT_PUBLIC_DEMO_MODE=true
```

---

## 🎬 7-Scene Client Demo Script

Use this structured walkthrough to demonstrate the application to stakeholders within 7-10 minutes:

### Scene 1: Management Dashboard Overview
1. Open [the operations demo](http://localhost:3000/operations-demo) and click **Management & Operations**.
2. Notice the high-level KPIs representing the organization: 128 active files, $48.6M volume, 9 stagnant files.
3. Read the dark **AI Management Brief** banner, showing that missing document collection represents 44% of delay bottlenecks.

### Scene 2: Identifying Blocker Bottlenecks
1. Scroll to the **Files Requiring Attention** table.
2. Locate the primary demo case: **Maria Rodriguez (JMB-1028)**.
3. Observe that her file has been stagnant in *Documents Pending* for 6 days due to "Bank statements missing". Click her row.

### Scene 3: AI Co-Pilot Assistance (360 File View)
1. In the **360° File Details** view, read the **AI File Summary** card in the right rail.
2. Notice that it correctly summarizes that Maria has government ID and pay stubs present but lacks bank statements.
3. In the **Recommended Action** card, click **Preview Follow-up Draft** to inspect the AI-drafted email reminder. Click **Copy Draft**.
4. Click **Create Phone Task** in the recommendation panel to schedule a phone check-in task. Confirm the task is added to the **Tasks** and **Activity** timelines.

### Scene 4: Role-Based Transition — Processor
1. In the top bar header, click the **Viewing As** switcher and select **Processor View**.
2. Observe how the dashboard shifts to a checklist-driven queue focusing on missing documents, processing stages, and internal operational deadlines.

### Scene 5: Role-Based Transition — Underwriter
1. In the top switcher, select **Underwriter View**.
2. Notice the queue now displays underwriting reviews and flags.
3. Locate **David Chen (JMB-1041)**. Select his row and notice the **File Change Verification** flag. AI has detected that David Chen's newly uploaded IRS tax transcript reflects self-employment income of $210,000, while the application records $180,000.

### Scene 6: Compliance Audit
1. Navigate to **Compliance Assist** in the left sidebar.
2. Review the regulatory checklist for **Maria Rodriguez (JMB-1028)**.
3. Toggle check items (such as *Identity information present* or *Asset document group*) and observe how checks transition from *missing* to *complete*. Note the strict warning banners reminding that a human remains responsible for final compliance reviews.

### Scene 7: Deployment Integration Options
1. Go to **Integrations** in the left sidebar.
2. Walk stakeholders through the three deployment patterns:
   - **Standalone**: MortgageOps AI runs as the primary portal.
   - **Salesforce-Integrated**: CRM owns the system of record while AI runs modular background triages.
   - **Hybrid (Recommended)**: Sales CRM integrates with the MortgageOps helper dashboard via API synchronization.
