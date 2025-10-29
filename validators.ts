/**
 * Input Validation Schemas
 * Using Joi for comprehensive input validation across all endpoints
 */

import Joi from "joi";

/** User registration validation schema */
export const registerSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(128).required().pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/),
});

/** User login validation schema */
export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

/** Content moderation request validation */
export const contentSchema = Joi.object({
  content: Joi.string().min(1).max(5000).required(),
  context: Joi.string().max(500),
  language: Joi.string().default("en"),
});

/** Moderation review validation */
export const reviewSchema = Joi.object({
  log_id: Joi.string().uuid().required(),
  action: Joi.string().valid("approve", "reject", "escalate").required(),
  notes: Joi.string().max(1000),
});

/** API key creation validation */
export const apiKeySchema = Joi.object({
  name: Joi.string().max(100).required(),
});

/**
 * Validate input against schema
 * @param data - Data to validate
 * @param schema - Joi schema
 * @returns Validation result with value and error
 */
export function validate(data: unknown, schema: Joi.Schema) {
  return schema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
}

/**
 * Format validation errors for response
 * @param error - Joi validation error
 * @returns Formatted error object
 */
export function formatValidationError(error: Joi.ValidationError) {
  const details: Record<string, string[]> = {};
  for (const detail of error.details) {
    const path = detail.path.join(".");
    if (!details[path]) {
      details[path] = [];
    }
    details[path].push(detail.message);
  }
  return details;
}
