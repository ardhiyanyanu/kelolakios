import {
  BadRequestException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

/**
 * Checks every parameter that declares a `schema`. The message is one
 * Indonesian text that the web app can show.
 */
export const validationPipe = new StandardSchemaValidationPipe({
  exceptionFactory: (issues) =>
    new BadRequestException(
      [...new Set(issues.map((issue) => issue.message))].join(' '),
    ),
});
