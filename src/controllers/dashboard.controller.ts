import { Request, Response, NextFunction } from "express";
import { sendResponse } from "../helpers/sendResponse";
import ApiError from "../errors/apiError";
import { getDashboardService } from "../services/dashboard.service";

export const getDashboard = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) throw new ApiError(401, "Authentication required");
    sendResponse(res, await getDashboardService(req.user));
  } catch (error) {
    next(error);
  }
};
