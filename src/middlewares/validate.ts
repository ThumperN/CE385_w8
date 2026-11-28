// src/middlewares/validate.ts — ตัวตรวจข้อมูลรวมศูนย์
// แนวคิด: route ไม่ต้องเขียน if ตรวจข้อมูลเองแม้แต่บรรทัดเดียว

import type { RequestHandler } from "express";
import type { ZodError, ZodType } from "zod";

interface Schemas {
  params?: ZodType;  // ส่วนที่อยู่ใน path เช่น /:id
  query?: ZodType;   // ส่วนที่อยู่หลัง ? เช่น ?page=2
  body?: ZodType;    // ส่วนที่อยู่ในตัวคำขอ (JSON)
}

// ผิดที่ path หรือ query → 400 Bad Request
// ผิดที่ body → 422 Unprocessable Entity
const STATUS_OF: Record<keyof Schemas, number> = {
  params: 400,
  query: 400,
  body: 422,
};

export function validate(schemas: Schemas): RequestHandler {
  return (req, res, next) => {
    const valid: Record<string, unknown> = {};

    // ตรวจตามลำดับ params → query → body
    // เจอผิดที่แรกแล้วหยุดทันที
    for (const source of ["params", "query", "body"] as const) {
      const schema = schemas[source];
      if (!schema) continue;

      const result = schema.safeParse(req[source]);

      if (!result.success) {
        // ติดป้ายไว้ว่าผิดที่ส่วนไหน
        (result.error as ZodError & { httpStatus?: number }).httpStatus =
          STATUS_OF[source];

        next(result.error);
        return;
      }

      valid[source] = result.data;
    }

    res.locals.valid = valid;
    next();
  };
}