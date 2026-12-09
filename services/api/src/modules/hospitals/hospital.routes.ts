import type { Database } from "../../db/client.ts";
import type { ApiRoute } from "../../http/route.ts";
import { createHospitalWorkspace, getHospitalWorkspace, hospitalsPath, listHospitalDirectory, updateHospitalWorkspace } from "./hospital.controller.ts";

export function hospitalRoutes(db: Database): ApiRoute[] {
  return [
    {
      path: hospitalsPath,
      methods: ["GET", "HEAD", "POST"],
      handle: (request, response) => request.method === "POST"
        ? createHospitalWorkspace(db, request, response)
        : listHospitalDirectory(db, response),
    },
    {
      path: `${hospitalsPath}/:slug`,
      methods: ["GET", "HEAD", "PUT"],
      handle: (request, response, _url, { slug }) => request.method === "PUT"
        ? updateHospitalWorkspace(db, request, response, slug)
        : getHospitalWorkspace(db, response, slug),
    },
  ];
}
