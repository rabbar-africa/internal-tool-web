// AppAnalytics isn't exported here: it needs the auth queries, which import
// `track` from this file. AppLayout imports it directly.
export { forgetUser, identifyUser, startAnalytics, track } from "./client";
export { analyticsEnabled } from "./config";
export type { PlainEventName, SignupStep } from "./events";
export { REPLAY_BLOCK, REPLAY_MASK, REPLAY_SAFE } from "./privacy";
