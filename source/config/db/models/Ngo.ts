import Location from "@config/db/models/Location";
import {
    BelongsTo,
    Column,
    DataType,
    Default,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

/**
 * Model representing a Ngo.
 * Each ngo is associated with a user, location, and company.
 */
@Table({ tableName: "ngos", timestamps: false })
export default class Ngo extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare ngo_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare reviewer_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare location_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare company_id: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    declare created_at: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    declare updated_at: number;

    @BelongsTo(() => Location, {
        foreignKey: "location_id",
        constraints: false
    })
    location: Location;
}
