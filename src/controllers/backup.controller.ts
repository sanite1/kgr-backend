import { Request, Response, NextFunction } from "express";
import { sendResponse } from "../helpers/sendResponse";
import {
  getBackupManifestService,
  getBackupPageService,
} from "../services/backup.service";

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export const getBackupManifest = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    sendResponse(
      res,
      await getBackupManifestService(str(req.query.from), str(req.query.to)),
    );
  } catch (error) {
    next(error);
  }
};

export const getBackupPage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    sendResponse(
      res,
      await getBackupPageService(
        req.params.key,
        str(req.query.from),
        str(req.query.to),
        str(req.query.page),
      ),
    );
  } catch (error) {
    next(error);
  }
};
