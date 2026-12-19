/**
 * Provider-neutral cloud document boundary.
 *
 * Local editing and Zustand persistence remain independent. A remote adapter
 * must implement this contract without becoming the editor's source of truth.
 */
export interface CloudIdentity {
  userId: string;
  email?: string;
  displayName?: string;
}

export interface CloudDocumentSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  contentBytes: number;
}

export interface CloudDocument extends CloudDocumentSummary {
  markdown: string;
  revisionUpdatedAt: string;
}

export interface CloudDocumentPage {
  documents: CloudDocumentSummary[];
  nextCursor?: string;
}

export interface CloudQuotaUsage {
  usedBytes: number;
  quotaBytes: number;
}

export type SaveCloudDocumentInput =
  | {
      documentId?: undefined;
      title: string;
      markdown: string;
    }
  | {
      documentId: string;
      expectedUpdatedAt: string;
      title: string;
      markdown: string;
    };

export interface SaveCloudDocumentResult {
  document: CloudDocumentSummary;
  quota: CloudQuotaUsage;
}

export type CloudDocumentErrorCode =
  | 'authentication_required'
  | 'document_not_found'
  | 'document_conflict'
  | 'account_quota_exceeded'
  | 'document_too_large'
  | 'invalid_document'
  | 'network_error'
  | 'unknown_error';

export class CloudDocumentError extends Error {
  public readonly code: CloudDocumentErrorCode;

  constructor(code: CloudDocumentErrorCode, message: string) {
    super(message);
    this.name = 'CloudDocumentError';
    this.code = code;
  }
}

/**
 * Implementations must derive owner identity from the authenticated session.
 * Never accept an owner ID from a document operation as an authorization input.
 */
export interface CloudDocumentRepository {
  getIdentity(): Promise<CloudIdentity | null>;
  listDocuments(options?: { limit?: number; cursor?: string }): Promise<CloudDocumentPage>;
  loadDocument(documentId: string): Promise<CloudDocument | null>;
  saveDocument(input: SaveCloudDocumentInput): Promise<SaveCloudDocumentResult>;
  deleteDocument(documentId: string): Promise<boolean>;
  getQuota(): Promise<CloudQuotaUsage>;
}
