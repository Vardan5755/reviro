import { IById } from "@common/io/ICustomService";
import { IGenerateTemplateGroup } from "@modules/location-service/services/template/generator/io/IGenerator";
import { FindOptions } from "sequelize";

export interface TemplateService
{
    fetchByLocationId(params: Partial<IById>, options?: FindOptions): Promise<IGenerateTemplateGroup>;
}
