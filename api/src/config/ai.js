/**
 * AI features: which tools each feature may use, its reasoning effort and limits.
 * The model is never named here: it always comes from OPENAI_MODEL (config.ai.model).
 */
import { config } from './env.js';

export const FEATURES = {
  // F1: helps a visitor choose a business to start with Right Human machines / kits
  consultant: {
    label: 'Business Consultant',
    effort: 'medium',
    tools: ['search_products', 'get_product', 'list_categories', 'search_knowledge'],
    loginRequired: false,
    maxOutputTokens: 1800,
  },
  // F2: finds products for a need / budget
  product_finder: {
    label: 'Product Finder',
    effort: 'low',
    tools: ['search_products', 'get_product', 'list_categories', 'search_knowledge'],
    loginRequired: false,
    maxOutputTokens: 1200,
  },
  // F4: answers about the logged-in customer's own orders (read only)
  order: {
    label: 'Order Assistant',
    effort: 'low',
    tools: ['get_my_orders', 'get_order', 'search_knowledge'],
    loginRequired: true,
    maxOutputTokens: 1000,
  },
};

export const AI = {
  get model() {
    return config.ai.model;
  },
  defaultEffort: config.ai.reasoningEffort,
  /** most tool rounds in one answer (each round is one OpenAI call) */
  maxToolRounds: 5,
  /** earlier messages of the thread sent with each question */
  historyMessages: 12,
  /** longest question accepted (characters) */
  maxMessageChars: 2000,
  /** OpenAI request timeout */
  timeoutMs: 60_000,
};

export const isFeature = (f) => Object.hasOwn(FEATURES, f);
