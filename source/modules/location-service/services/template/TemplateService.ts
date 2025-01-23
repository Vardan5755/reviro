import { IById } from "@common/io/ICustomService";
import {
    IGenerateTemplate,
    ITemplate
} from "@modules/location-service/services/io/ITemplate";
import { FindOptions } from "sequelize";

export interface TemplateService
{
    fetchByLocationId(params: Partial<IById>, body?: Partial<ITemplate>, options?: FindOptions): Promise<IGenerateTemplate[]>;
}
