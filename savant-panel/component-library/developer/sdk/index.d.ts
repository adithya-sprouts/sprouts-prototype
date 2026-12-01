export type Theme = 'light' | 'dark' | 'system';
export interface WorkspaceContext { workspaceId: string; pageId: string; revision: string | number; [key: string]: unknown }
export interface PlanStep { id: string; text: string }
export interface Plan { id: string; revision: number; title: string; steps: PlanStep[]; scope?: Record<string, unknown> }
export interface Attachment { id: string; name: string; size: number; mimeType: string; url?: string }
export interface SubmitRequest { text: string; files?: Attachment[]; reply?: { messageId: string; text?: string }; plan?: boolean; [key: string]: unknown }
export interface ActionRequest { name: string; data?: unknown; background?: boolean }
export interface UploadRequest { file: File; attachmentId?: string }
export type VoiceRequest = { command: 'start' | 'mute' | 'unmute' | 'end' } | {command:'context';utteranceId:string;context:{files:Attachment[];reply?:{messageId:string;text?:string};skill?:unknown;plan?:boolean}};
export type ProviderEvent =
 | { type: 'activity'; label: string; steps?: string[] }
 | { type: 'text-delta'; messageId: string; text: string }
 | { type: 'message'; message: { id: string; text: string; sources?: {url:string;title:string}[]; followups?: {label:string;prompt?:string}[] } }
 | { type: 'plan'; plan: Plan }
 | { type: 'question'; question: { id: string; title: string; options: { id: string; label: string }[] } }
 | { type: 'voice-state'; state: 'connecting' | 'listening' | 'muted' | 'thinking' | 'speaking' | 'ended' }
 | { type: 'transcript'; utteranceId: string; text: string; final: boolean }
 | { type: 'complete' }
 | { type: 'error'; code?: string; message: string };
export type ScopedEvent = (ProviderEvent | { type: 'task-start'; lane: string } | { type: 'cancelled'; reason: string }) & { chatId: string; taskId: string; sequence: number };
export interface Invocation { chatId: string; taskId: string; context: WorkspaceContext; signal: AbortSignal; emit(event: ProviderEvent): boolean }
export type ProviderResult = void | { id?: string; text: string } | ProviderEvent | AsyncIterable<ProviderEvent>;
export interface SavantProvider {
 capabilities?: { memory?: boolean; history?: boolean; skills?: boolean; computerUse?: boolean };
 submit(request: SubmitRequest, invocation: Invocation): ProviderResult | Promise<ProviderResult>;
 approvePlan?(plan: Plan, invocation: Invocation): ProviderResult | Promise<ProviderResult>;
 action?(request: ActionRequest, invocation: Invocation): unknown | Promise<unknown>;
 upload?(request: UploadRequest, invocation: Invocation): Attachment | Promise<Attachment>;
 /** Keep emit and signal for the session. On abort, stop tracks/audio and close sockets. */
 voice?(request: VoiceRequest, invocation: Invocation): unknown | Promise<unknown>;
}
export interface Capabilities { memory: boolean; history: boolean; skills: boolean; computerUse: boolean; plans: boolean; actions: boolean; uploads: boolean; voice: boolean }
export interface OperationResult { taskId: string; result?: unknown; cancelled?: boolean }
export interface SavantController {
 submit(chatId: string, request: SubmitRequest): Promise<OperationResult>;
 approvePlan(chatId: string, plan: Plan): Promise<OperationResult>;
 action(chatId: string, request: ActionRequest): Promise<OperationResult>;
 upload(chatId: string, request: UploadRequest): Promise<OperationResult>;
 voice(chatId: string, request: VoiceRequest): Promise<OperationResult>;
 activate(chatId: string): void;
 cancel(chatId?: string | null, reason?: string): void;
 setContext(context: WorkspaceContext): boolean;
 getContext(): WorkspaceContext;
 getActiveChat(): string | null;
 dispose(): void;
 capabilities: Readonly<Capabilities>;
}
export interface ControllerOptions { provider: SavantProvider; context: WorkspaceContext; onEvent?(event: ScopedEvent): void; onError?(error: unknown): void }
export interface MountOptions extends ControllerOptions {
 container: HTMLElement; panelUrl: string; theme?: Theme; title?: string; onReady?(): void; window?: Window;
}
export interface SavantMount {
 frame: HTMLIFrameElement; controller: SavantController;
 setContext(context: WorkspaceContext): void; setTheme(theme: Theme): void; cancel(): void; dispose(): void;
}
export function createSavantController(options: ControllerOptions): SavantController;
export function mountSavant(options: MountOptions): SavantMount;
export function attachSavant(frame: HTMLIFrameElement, options: Omit<MountOptions, 'container'>): SavantMount;
export type RequestMethod = 'submit' | 'approve-plan' | 'action' | 'upload' | 'voice' | 'cancel' | 'activate';
export interface FrameClient { readonly ready: boolean; request<T = unknown>(method: RequestMethod, chatId: string, payload?: unknown): Promise<T>; dispose(): void }
export function createFrameClient(options?: {window?: Window; onInit?(data: { context: WorkspaceContext; theme: Theme; capabilities: Capabilities }): void; onEvent?(event: ScopedEvent): void}): FrameClient;
export class SavantError extends Error { code: string; publicMessage: string; constructor(code: string, publicMessage: string, cause?: unknown) }
export const CHANNEL: 'savant.ui';
export const VERSION: 1;
