import { Router, type IRouter } from "express";
import healthRouter from "./health";
import studiosRouter from "./studios";

const router: IRouter = Router();

router.use(healthRouter);
router.use(studiosRouter);

export default router;
