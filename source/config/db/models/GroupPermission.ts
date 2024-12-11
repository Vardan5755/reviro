import Group from "@config/db/models/Group";
import Permission from "@config/db/models/Permission";
import {
    Column,
    DataType,
    Default,
    ForeignKey,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

/**
 * Model representing a GroupPermission.
 */
@Table({ tableName: "group_permissions", timestamps: false })
export default class GroupPermission extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare group_permission_id: string;

    @ForeignKey(() => Group)
    @Column({ type: DataType.STRING, allowNull: false })
    declare group_id: string;

    @ForeignKey(() => Permission)
    @Column({ type: DataType.STRING, allowNull: false })
    declare permission_id: string;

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
