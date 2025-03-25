import Partner from "@config/db/models/Partner";
import { IRegion } from "@modules/region-service/services/io/IRegion";
import {
    Column,
    DataType,
    Default,
    HasMany,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

interface PartnerCreationAttributes extends Omit<IRegion, "region_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Partner.
 */
@Table({ tableName: "regions", timestamps: false })
export default class Region extends Model<IRegion, PartnerCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare region_id: string;

    @Column({ type: DataType.STRING, unique: true, allowNull: false })
    declare iso: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare name: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare currency_code: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare currency_name: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare phone: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
    declare created_at: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
    declare updated_at: number;

    @HasMany(() => Partner)
    declare partners: Partner[];
}
