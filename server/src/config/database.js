// Database schema definitions for AI context
// This schema is sent to the LLM to help generate accurate MongoDB queries

export const databaseSchema = {
  collections: {
    customers: {
      description: "Stores customer information including contact details and business classification",
      fields: {
        _id: { type: "ObjectId", description: "Unique identifier" },
        name: { type: "String", description: "Customer/Company name" },
        email: { type: "String", description: "Primary email address" },
        phone: { type: "String", description: "Phone number" },
        company: { type: "String", description: "Company name (if different from name)" },
        industry: { type: "String", description: "Industry sector (e.g., Technology, Healthcare, Finance)" },
        tier: { type: "String", enum: ["enterprise", "mid-market", "small-business", "startup"], description: "Customer tier/segment" },
        status: { type: "String", enum: ["active", "inactive", "churned", "prospect"], description: "Customer status" },
        acquisitionDate: { type: "Date", description: "Date when customer was acquired" },
        lastContactDate: { type: "Date", description: "Date of last interaction" },
        assignedRep: { type: "String", description: "Name of assigned sales representative" },
        tags: { type: "Array<String>", description: "Custom tags for categorization" },
        metadata: {
          type: "Object",
          description: "Additional customer metadata",
          fields: {
            source: { type: "String", description: "Lead source (e.g., referral, website, trade-show)" },
            notes: { type: "String", description: "General notes about the customer" }
          }
        },
        churnRiskScore: { type: "Number", description: "AI-calculated churn risk score (1-100)", min: 1, max: 100 },
        createdAt: { type: "Date", description: "Record creation timestamp" },
        updatedAt: { type: "Date", description: "Record last update timestamp" }
      }
    },
    orders: {
      description: "Stores order/transaction records linked to customers",
      fields: {
        _id: { type: "ObjectId", description: "Unique identifier" },
        customerId: { type: "ObjectId", ref: "customers", description: "Reference to customer" },
        orderNumber: { type: "String", description: "Human-readable order number" },
        status: { type: "String", enum: ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"], description: "Order status" },
        items: {
          type: "Array<Object>",
          description: "List of ordered items",
          fields: {
            productName: { type: "String", description: "Name of the product" },
            productCategory: { type: "String", description: "Product category" },
            quantity: { type: "Number", description: "Quantity ordered" },
            unitPrice: { type: "Number", description: "Price per unit" },
            totalPrice: { type: "Number", description: "Total price for this line item" }
          }
        },
        totalAmount: { type: "Number", description: "Total order amount in USD" },
        discount: { type: "Number", description: "Discount applied (percentage or amount)" },
        paymentMethod: { type: "String", description: "Payment method used" },
        orderDate: { type: "Date", description: "Date when order was placed" },
        deliveryDate: { type: "Date", description: "Expected or actual delivery date" },
        createdAt: { type: "Date", description: "Record creation timestamp" },
        updatedAt: { type: "Date", description: "Record last update timestamp" }
      }
    },
    interactions: {
      description: "Stores all customer interactions (emails, calls, meetings)",
      fields: {
        _id: { type: "ObjectId", description: "Unique identifier" },
        customerId: { type: "ObjectId", ref: "customers", description: "Reference to customer" },
        type: { type: "String", enum: ["email", "call", "meeting", "demo", "support"], description: "Type of interaction" },
        subject: { type: "String", description: "Subject or title of interaction" },
        summary: { type: "String", description: "Brief summary of the interaction" },
        outcome: { type: "String", enum: ["positive", "neutral", "negative", "pending"], description: "Outcome of interaction" },
        scheduledAt: { type: "Date", description: "When interaction was/will be" },
        duration: { type: "Number", description: "Duration in minutes" },
        performedBy: { type: "String", description: "Sales rep who performed interaction" },
        createdAt: { type: "Date", description: "Record creation timestamp" }
      }
    },
    emailSequences: {
      description: "Stores automated email sequences for sales outreach",
      fields: {
        _id: { type: "ObjectId", description: "Unique identifier" },
        customerId: { type: "ObjectId", ref: "customers", description: "Reference to customer" },
        sequenceName: { type: "String", description: "Name of the email sequence" },
        status: { type: "String", enum: ["active", "paused", "completed", "cancelled"], description: "Sequence status" },
        steps: {
          type: "Array<Object>",
          description: "Email steps in the sequence",
          fields: {
            stepNumber: { type: "Number", description: "Step order (1, 2, 3...)" },
            dayOffset: { type: "Number", description: "Days after sequence start" },
            subject: { type: "String", description: "Email subject" },
            body: { type: "String", description: "Email body content" },
            status: { type: "String", enum: ["pending", "sent", "opened", "clicked", "replied"], description: "Step status" },
            sentAt: { type: "Date", description: "When email was sent" }
          }
        },
        startedAt: { type: "Date", description: "When sequence was started" },
        completedAt: { type: "Date", description: "When sequence was completed" },
        createdAt: { type: "Date", description: "Record creation timestamp" }
      }
    }
  },
  relationships: [
    { from: "orders.customerId", to: "customers._id", type: "many-to-one" },
    { from: "interactions.customerId", to: "customers._id", type: "many-to-one" },
    { from: "emailSequences.customerId", to: "customers._id", type: "many-to-one" }
  ]
};

export const getSchemaContext = () => {
  return JSON.stringify(databaseSchema, null, 2);
};
