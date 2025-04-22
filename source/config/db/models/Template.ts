import { Column, DataType, Default, Model, PrimaryKey, Table } from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

@Table({ tableName: "templates", timestamps: false })
export class Template extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare template_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare name: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare platform: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare material_type: string;

    @Column({ type: DataType.STRING })
    declare file_path: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare export_format: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare render_case: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare template_type: string;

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
}
