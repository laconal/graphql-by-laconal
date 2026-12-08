import { unwrapResolverError } from '@apollo/server/errors';
import { GraphQLError, GraphQLFormattedError } from 'graphql';
import { DomainError } from '../wallet/domain/exceptions/index.js';

const internalErrorSummary = 'Internal server error';

/**
 * Shapes every error the GraphQL API returns:
 * - DomainError: its statusCode, summary and details go into `extensions`;
 * - errors from GraphQL itself (parsing, validation, variable coercion)
 *   are returned unchanged;
 * - anything else (database, bugs) is hidden behind a 500. Nest's
 *   ExceptionsHandler has already logged the original error.
 */
export function format_graphql_error(
  formattedError: GraphQLFormattedError,
  error: unknown,
): GraphQLFormattedError {
  const original = unwrapResolverError(error);

  if (original instanceof DomainError) {
    return {
      message: original.summary,
      locations: formattedError.locations,
      path: formattedError.path,
      extensions: {
        statusCode: original.statusCode,
        summary: original.summary,
        details: original.details,
      },
    };
  }

  if (original instanceof GraphQLError) {
    return formattedError;
  }

  return {
    message: internalErrorSummary,
    locations: formattedError.locations,
    path: formattedError.path,
    extensions: {
      statusCode: 500,
      summary: internalErrorSummary,
      details: null,
    },
  };
}
