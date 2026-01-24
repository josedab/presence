import { SvelteComponent } from "svelte";
import { type CursorsOptions } from '../stores';
declare const __propDef: {
    props: {
        options?: CursorsOptions;
        showNames?: boolean;
    };
    events: {
        [evt: string]: CustomEvent<any>;
    };
    slots: {};
    exports?: {} | undefined;
    bindings?: string | undefined;
};
export type CursorsProps = typeof __propDef.props;
export type CursorsEvents = typeof __propDef.events;
export type CursorsSlots = typeof __propDef.slots;
export default class Cursors extends SvelteComponent<CursorsProps, CursorsEvents, CursorsSlots> {
}
export {};
//# sourceMappingURL=Cursors.svelte.d.ts.map