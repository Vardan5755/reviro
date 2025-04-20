import Location from "@config/db/models/Location";
import { BelongsTo, Column, DataType, Default, ForeignKey, Model, PrimaryKey, Table } from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import { Template } from "./Template";

@Table({ tableName: "generated_templates", timestamps: false })
export class GeneratedTemplate extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare generated_template_id: string;

    @ForeignKey(() => Location)
    @Column({ type: DataType.INTEGER, allowNull: false })
    declare location_id: string;

    @ForeignKey(() => Template)
    @Column({ type: DataType.INTEGER, allowNull: false })
    declare template_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare qr_code: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare generated_path: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare locale: string;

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

    @BelongsTo(() => Location)
    declare location: Location;
}
