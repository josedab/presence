import { SvelteComponent } from "svelte";
declare const __propDef: {
    props: {
        maxAvatars?: number;
        showSelf?: boolean;
    };
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
    exports?: {} | undefined;
    bindings?: string | undefined;
};
export type PresenceAvatarsProps = typeof __propDef.props;
export type PresenceAvatarsEvents = typeof __propDef.events;
export type PresenceAvatarsSlots = typeof __propDef.slots;
export default class PresenceAvatars extends SvelteComponent<PresenceAvatarsProps, PresenceAvatarsEvents, PresenceAvatarsSlots> {
}
export {};
//# sourceMappingURL=PresenceAvatars.svelte.d.ts.map