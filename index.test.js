import { Toasty } from "./index.js";

const t1 = new Toasty(Toasty.POSITIONS.bottommiddle, 2);
t1.info(1);
t1.success('Saved');
t1.warn('Low disk space');
t1.error('Request failed');

const t2 = new Toasty();
t2.info(1);
t2.success('Saved');
t2.warn('Low disk space');
t2.error('Request failed');
