import { IById } from "@common/io/ICustomService";
import { ITemplate } from "@modules/location-service/services/io/ITemplate";
import {
    IGenerateTemplateGroup
} from "@modules/location-service/services/template/generator/io/IGenerator";
import { FindOptions } from "sequelize";

export interface TemplateService
{
    fetchByLocationId(params: Partial<IById>, body?: Partial<ITemplate>, options?: FindOptions): Promise<IGenerateTemplateGroup>;
}
