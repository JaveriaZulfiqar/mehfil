/** An expected "you may not do that" failure. Kept in its own module so server files can share it without import cycles. */
export class ForbiddenError extends Error {
  constructor(message = "Not allowed") {
    super(message);
  }
}
