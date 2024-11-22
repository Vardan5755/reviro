import { PaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";
import { IDeleteBody } from "../io/ICustomService";

export interface Service
{
    create(body: {}): Promise<{}>;

    update(body: {}): Promise<{}>;

    delete(params: {}): Promise<IDeleteBody>;

    fetchAll(params: {}, options?: FindOptions): Promise<PaginatedResult<{}>>;

    fetchById(params: {}, options?: FindOptions): Promise<{}>;

    validateOutput(params: {} | {}[]): {} | {}[];
}
