import { FindOptions } from "sequelize";
import { IDeleteBody } from "../io/ICustomService";

export interface Service
{
    create(body: {}): Promise<{}>;

    update(body: {}): Promise<{}>;

    delete(params: {}): Promise<IDeleteBody>;

    fetchAll(options?: FindOptions): Promise<{}[]>;

    fetchById(params: {}, options?: FindOptions): Promise<{}>;

    validateOutput(params: {} | {}[]): {} | {}[];
}
