import Group from "@config/db/models/Group";
import User from "@config/db/models/User";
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
 * Model representing a UserGroup.
 */
@Table({ tableName: "user_groups", timestamps: false })
export default class UserGroup extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare user_group_id: string;

    @ForeignKey(() => User)
    @Column({ type: DataType.STRING, allowNull: false })
    declare user_id: string;

    @ForeignKey(() => Group)
    @Column({ type: DataType.STRING, allowNull: false })
    declare group_id: string;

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
