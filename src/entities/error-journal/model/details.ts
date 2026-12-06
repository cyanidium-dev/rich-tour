export type JournalRequest = { ip?: string; userAgent?: string };

export type JournalErrorDetails = {
  name?: string;
  message?: string;
  code?: string;
  httpStatus?: number | string;
  endpoint?: string;
  response?: unknown;
  cause?: JournalErrorDetails | string;
};
