/**
 * 执行日志服务：基于关系型数据库（RDB）。
 *
 * 与存档不同，日志是"按时间追加、按时间查询"的流水数据，适合用表来承载：
 * 每一次选择都会写一行，记录所在节点、选项、新增线索和时间。
 * 结案时按时间倒序读出，构成"调查经过"，也就是规则引擎的执行顺序证据。
 */

import { relationalStore } from '@kit.ArkData';
import { common } from '@kit.AbilityKit';
import { BusinessError } from '@kit.BasicServicesKit';

/** 日志表名 */
const TABLE_NAME: string = 'event_log';

/** 一条日志记录 */
export class LogEntry {
  id: number;
  nodeId: string;
  nodeTitle: string;
  choiceLabel: string;
  clueId: string;
  createdAt: number;

  constructor(id: number, nodeId: string, nodeTitle: string, choiceLabel: string, clueId: string, createdAt: number) {
    this.id = id;
    this.nodeId = nodeId;
    this.nodeTitle = nodeTitle;
    this.choiceLabel = choiceLabel;
    this.clueId = clueId;
    this.createdAt = createdAt;
  }
}

export class LogService {
  private static store: relationalStore.RdbStore | undefined = undefined;

  private static async instance(context: common.Context): Promise<relationalStore.RdbStore | undefined> {
    if (LogService.store !== undefined) {
      return LogService.store;
    }
    try {
      const config: relationalStore.StoreConfig = {
        name: 'misty_archive.db',
        securityLevel: relationalStore.SecurityLevel.S1,
        encrypt: false
      };
      const store: relationalStore.RdbStore = await relationalStore.getRdbStore(context, config);
      await store.executeSql('CREATE TABLE IF NOT EXISTS ' + TABLE_NAME + ' (' +
        'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
        'node_id TEXT NOT NULL, ' +
        'node_title TEXT NOT NULL, ' +
        'choice_label TEXT NOT NULL, ' +
        'clue_id TEXT NOT NULL, ' +
        'created_at INTEGER NOT NULL)');
      LogService.store = store;
      return store;
    } catch (error) {
      const err = error as BusinessError;
      console.error(`[LogService] 打开数据库失败: code=${err.code} message=${err.message}`);
      return undefined;
    }
  }

  /** 追加一条选择记录；失败只记录日志，不影响调查流程 */
  static async append(context: common.Context, nodeId: string, nodeTitle: string,
    choiceLabel: string, clueId: string, createdAt: number): Promise<boolean> {
    const store = await LogService.instance(context);
    if (store === undefined) {
      return false;
    }
    try {
      const bucket: relationalStore.ValuesBucket = {
        'node_id': nodeId,
        'node_title': nodeTitle,
        'choice_label': choiceLabel,
        'clue_id': clueId,
        'created_at': createdAt
      };
      await store.insert(TABLE_NAME, bucket);
      return true;
    } catch (error) {
      const err = error as BusinessError;
      console.error(`[LogService] 写入日志失败: code=${err.code} message=${err.message}`);
      return false;
    }
  }

  /** 读取最近的若干条记录，按时间倒序 */
  static async recent(context: common.Context, limit: number): Promise<Array<LogEntry>> {
    const result: Array<LogEntry> = [];
    const store = await LogService.instance(context);
    if (store === undefined) {
      return result;
    }
    try {
      const predicates = new relationalStore.RdbPredicates(TABLE_NAME);
      predicates.orderByDesc('created_at');
      predicates.limitAs(limit);
      const rows: relationalStore.ResultSet = await store.query(predicates, ['id', 'node_id', 'node_title',
        'choice_label', 'clue_id', 'created_at']);
      while (rows.goToNextRow()) {
        const entry = new LogEntry(rows.getLong(rows.getColumnIndex('id')),
          rows.getString(rows.getColumnIndex('node_id')),
          rows.getString(rows.getColumnIndex('node_title')),
          rows.getString(rows.getColumnIndex('choice_label')),
          rows.getString(rows.getColumnIndex('clue_id')),
          rows.getLong(rows.getColumnIndex('created_at')));
        result.push(entry);
      }
      rows.close();
    } catch (error) {
      const err = error as BusinessError;
      console.error(`[LogService] 查询日志失败: code=${err.code} message=${err.message}`);
    }
    return result;
  }

  /** 清空日志（重新调查时调用） */
  static async clear(context: common.Context): Promise<void> {
    const store = await LogService.instance(context);
    if (store === undefined) {
      return;
    }
    try {
      await store.executeSql('DELETE FROM ' + TABLE_NAME);
    } catch (error) {
      const err = error as BusinessError;
      console.error(`[LogService] 清空日志失败: code=${err.code} message=${err.message}`);
    }
  }
}
