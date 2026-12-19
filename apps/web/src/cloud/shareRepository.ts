export type ShareExpiryDays = 7 | 30 | 90;

export interface ShareLinkSummary {
  id: string;
  documentId: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
}

export interface CreatedShareLink extends ShareLinkSummary {
  /** Returned at publish time. Never persist the raw token on the server. */
  url: string;
}

export interface SharedDocumentSnapshot {
  id: string;
  title: string;
  markdown: string;
  publishedAt: string;
  expiresAt: string;
}

export type PublicShareReadResult =
  | { status: 'available'; document: SharedDocumentSnapshot }
  | { status: 'expired'; expiresAt: string }
  | { status: 'revoked' }
  | { status: 'not_found' };

/**
 * Anonymous reads return an immutable published snapshot, never the private
 * live document. Owner operations derive ownership from the authenticated session.
 */
export interface PublicShareRepository {
  publish(documentId: string, expiresInDays?: ShareExpiryDays): Promise<CreatedShareLink>;
  listForDocument(documentId: string): Promise<ShareLinkSummary[]>;
  extend(shareId: string, expiresInDays: ShareExpiryDays): Promise<ShareLinkSummary>;
  revoke(shareId: string): Promise<void>;
  /** The raw token is sensitive input: implementations must never log it. */
  read(token: string): Promise<PublicShareReadResult>;
}

/** Runtime adapter is registered by the cloud integration layer when configured. */
let publicShareRepository: PublicShareRepository | null = null;

export function configurePublicShareRepository(repository: PublicShareRepository | null): void {
  publicShareRepository = repository;
}

export function getPublicShareRepository(): PublicShareRepository | null {
  return publicShareRepository;
}
