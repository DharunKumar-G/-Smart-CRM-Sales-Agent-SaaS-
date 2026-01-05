# 🚀 Smart CRM Sales Agent (SaaS)

An AI-powered CRM that converts natural language to MongoDB aggregation pipelines and generates personalized sales outreach. This application helps sales teams identify high-value opportunities and close deals faster through intelligent automation.

![Smart CRM](https://via.placeholder.com/800x400/1e293b/3b82f6?text=Smart+CRM+Sales+Agent)

## ✨ Features

### Core Features

- **🔍 Natural Language to Database (NL-to-DB)**: Ask questions about your CRM data in plain English
  - "Show me the top 5 enterprise clients who spent over $5,000 last year"
  - "List customers with churn risk score above 70"
  - "Find inactive customers who haven't ordered in 30 days"

- **📊 Dynamic Aggregation**: AI-generated MongoDB aggregation pipelines with multi-collection lookups

- **✉️ One-Click Email Generation**: Generate personalized re-engagement emails based on customer history

- **📈 Data-Driven Personalization**: Emails include specific data points (e.g., "Since your last order of 50 units...")

### Optional Features (Included)

- **🎯 Churn Risk Prediction**: AI analyzes transaction frequency and assigns Risk Scores (1-100)
  - Color-coded UI: 🔴 High (70-100) | 🟡 Medium (40-69) | 🟢 Low (1-39)
  - Factor analysis explains why customers are at risk

- **📬 Sales Sequence Automation**: Automated 3-step email sequences
  - Day 1: Friendly check-in
  - Day 7: New feature/value update
  - Day 14: Special discount offer

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     React Frontend                          │
│  ┌─────────┐ ┌──────────┐ ┌───────────┐ ┌───────────────┐  │
│  │Dashboard│ │ AI Query │ │ Customers │ │Email Sequences│  │
│  └─────────┘ └──────────┘ └───────────┘ └───────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   Express.js Backend                        │
│  ┌──────────────┐ ┌────────────────┐ ┌──────────────────┐  │
│  │ NL-to-Query  │ │Email Generation│ │ Churn Prediction │  │
│  │   Service    │ │    Service     │ │     Service      │  │
│  └──────────────┘ └────────────────┘ └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
        │                    │                    │
        ▼                    ▼                    ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│    OpenAI     │    │   SendGrid    │    │   MongoDB     │
│   GPT-4 API   │    │   Email API   │    │   Database    │
└───────────────┘    └───────────────┘    └───────────────┘
```

## 📁 Project Structure

```
sales-crm-agent/
├── client/                    # React Frontend
│   ├── src/
│   │   ├── api/              # API client
│   │   ├── components/       # Reusable components
│   │   │   ├── Layout.jsx
│   │   │   ├── ResultsTable.jsx
│   │   │   ├── EmailDrafts.jsx
│   │   │   ├── SequencePreview.jsx
│   │   │   ├── RiskBadge.jsx
│   │   │   └── TierBadge.jsx
│   │   ├── pages/            # Page components
│   │   │   ├── Dashboard.jsx
│   │   │   ├── QueryChat.jsx
│   │   │   ├── Customers.jsx
│   │   │   ├── CustomerDetail.jsx
│   │   │   ├── ChurnRisk.jsx
│   │   │   └── EmailSequences.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── server/                    # Express Backend
│   ├── src/
│   │   ├── config/           # Configuration
│   │   │   └── database.js   # Schema for AI context
│   │   ├── models/           # MongoDB models
│   │   │   ├── Customer.js
│   │   │   ├── Order.js
│   │   │   ├── Interaction.js
│   │   │   └── EmailSequence.js
│   │   ├── routes/           # API routes
│   │   │   ├── query.routes.js
│   │   │   ├── customer.routes.js
│   │   │   ├── email.routes.js
│   │   │   └── analytics.routes.js
│   │   ├── services/         # Business logic
│   │   │   ├── nlToQuery.service.js
│   │   │   ├── emailGeneration.service.js
│   │   │   ├── emailSending.service.js
│   │   │   └── churnPrediction.service.js
│   │   ├── utils/
│   │   │   └── logger.js
│   │   ├── scripts/
│   │   │   └── seed.js       # Database seeder
│   │   └── index.js          # Server entry
│   └── package.json
│
├── .env.example              # Environment template
├── .gitignore
├── package.json              # Root package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- MongoDB (local or Atlas)
- OpenAI API Key
- SendGrid API Key (for email sending)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/DharunKumar-G/-Smart-CRM-Sales-Agent-SaaS-.git
   cd sales-crm-agent
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Configure environment**
   ```bash
   cp .env.example server/.env
   ```
   
   Edit `server/.env` with your credentials:
   ```env
   MONGODB_URI=mongodb://localhost:27017/smart-crm
   OPENAI_API_KEY=your_openai_api_key
   SENDGRID_API_KEY=your_sendgrid_api_key
   SENDGRID_FROM_EMAIL=sales@yourcompany.com
   ```

4. **Seed the database**
   ```bash
   npm run seed
   ```

5. **Start development servers**
   ```bash
   npm run dev
   ```

   This starts:
   - Backend: http://localhost:5000
   - Frontend: http://localhost:5173

## 💡 Usage

### Natural Language Queries

The AI Query page accepts natural language questions:

| Query | What it does |
|-------|-------------|
| "Show me enterprise clients who spent over $5,000 last year" | Finds high-value enterprise customers |
| "List customers with churn risk above 70" | Shows at-risk customers |
| "Find customers who haven't ordered in 30 days" | Identifies inactive accounts |
| "Get top 10 customers by revenue" | Revenue leaderboard |

### Generating Emails

1. Run a query to find target customers
2. Click "Draft Emails" to generate personalized content
3. Review and edit drafts
4. Click "Send via SendGrid" to send

### Email Sequences

1. Query for target customers
2. Click "Create Sequences" to generate 3-step campaigns
3. Save sequences to activate them
4. Monitor and manage from the Email Sequences page

## 🔌 API Reference

### Query Endpoints

```http
POST /api/query/natural-language
Content-Type: application/json

{
  "query": "Show me enterprise customers with high churn risk"
}
```

### Customer Endpoints

```http
GET /api/customers
GET /api/customers/:id
GET /api/customers/:id/churn-risk
POST /api/customers
PUT /api/customers/:id
DELETE /api/customers/:id
```

### Email Endpoints

```http
POST /api/emails/generate
POST /api/emails/send
POST /api/emails/sequence/generate
POST /api/emails/sequence/save
GET /api/emails/sequences
```

### Analytics Endpoints

```http
GET /api/analytics/dashboard
GET /api/analytics/churn-risk
GET /api/analytics/churn-risk/high
GET /api/analytics/revenue-trends
GET /api/analytics/top-customers
GET /api/analytics/inactive-customers
```

## 🛠️ Technology Stack

### Frontend
- **React 18** - UI library
- **Vite** - Build tool
- **TailwindCSS** - Styling
- **React Query** - Data fetching
- **Recharts** - Charts
- **React Router** - Navigation
- **Lucide React** - Icons

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **OpenAI** - AI/LLM
- **SendGrid** - Email delivery
- **Winston** - Logging

## 🔒 Security Notes

- API keys are stored in environment variables
- MongoDB pipelines are validated before execution
- Dangerous operators ($out, $merge, etc.) are blocked
- CORS is configured for the frontend origin

## 📊 Database Schema

### Customers
- name, email, phone, company
- industry, tier (enterprise/mid-market/small-business/startup)
- status (active/inactive/churned/prospect)
- churnRiskScore (1-100)
- lastContactDate, acquisitionDate

### Orders
- customerId (reference)
- orderNumber, status
- items (array), totalAmount
- orderDate, deliveryDate

### Interactions
- customerId (reference)
- type (email/call/meeting/demo/support)
- subject, summary, outcome
- scheduledAt, performedBy

### EmailSequences
- customerId (reference)
- sequenceName, status
- steps (3-step sequence with subject, body, status)

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 👨‍💻 Author

**Dharun Kumar G**

---

Made with ❤️ using AI-powered development
