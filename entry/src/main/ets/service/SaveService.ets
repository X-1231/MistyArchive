/**
 * 存档服务：基于 Preferences 的键值持久化。
 *
 * 为什么用 Preferences 而不是 RDB：存档是一份整体状态，读写都是"取全量/存全量"，
 * 用键值对直接存一段 JSON 比建表更简单，也不需要事务；RDB 则用于按时间追加的
 * 执行日志（见 LogService）。
 *
 * 所有异常都在本层被吸收：Preferences 打开失败、写入失败返回 false，
 * 由界面决定是否提示，绝不让异常穿透到 UI 线程。
 */

import { preferences } from '@kit.ArkData';
import { common } from '@kit.AbilityKit';
import { BusinessError } from '@kit.BasicServicesKit';
import { AUTO_KEY, decode, DecodeResult, encode, PREF_NAME, SAVE_KEY } from '../logic/SaveCodec';
import { GameState } from '../model/Types';

export class SaveService {
  private static pref: preferences.Preferences | undefined = undefined;

  /** 惰性打开偏好实例，失败时返回 undefined */
  private static async instance(context: common.Context): Promise<preferences.Preferences | undefined> {
    if (SaveService.pref !== undefined) {
      return SaveService.pref;
    }
    try {
      const options: preferences.Options = { name: PREF_NAME };
      const pref: preferences.Preferences = await preferences.getPreferences(context, options);
      SaveService.pref = pref;
      return pref;
    } catch (error) {
      const err = error as BusinessError;
      console.error(`[SaveService] 打开偏好失败: code=${err.code} message=${err.message}`);
      return undefined;
    }
  }

  /** 写入主存档 */
  static async saveMain(context: common.Context, state: GameState): Promise<boolean> {
    return SaveService.write(context, SAVE_KEY, state);
  }

  /** 写入自动存档 */
  static async saveAuto(context: common.Context, state: GameState): Promise<boolean> {
    return SaveService.write(context, AUTO_KEY, state);
  }

  private static async write(context: common.Context, key: string, state: GameState): Promise<boolean> {
    const pref = await SaveService.instance(context);
    if (pref === undefined) {
      return false;
    }
    try {
      await pref.put(key, encode(state));
      await pref.flush();
      return true;
    } catch (error) {
      const err = error as BusinessError;
      console.error(`[SaveService] 写入 ${key} 失败: code=${err.code} message=${err.message}`);
      return false;
    }
  }

  /** 读取主存档；不存在或损坏时返回 ok=false 的结果 */
  static async loadMain(context: common.Context): Promise<DecodeResult> {
    return SaveService.read(context, SAVE_KEY);
  }

  /** 读取自动存档，主存档缺失时作为兜底 */
  static async loadAuto(context: common.Context): Promise<DecodeResult> {
    return SaveService.read(context, AUTO_KEY);
  }

  private static async read(context: common.Context, key: string): Promise<DecodeResult> {
    const pref = await SaveService.instance(context);
    if (pref === undefined) {
      return decode('');
    }
    try {
      const value: preferences.ValueType = await pref.get(key, '');
      const raw: string = typeof value === 'string' ? value as string : '';
      return decode(raw);
    } catch (error) {
      const err = error as BusinessError;
      console.error(`[SaveService] 读取 ${key} 失败: code=${err.code} message=${err.message}`);
      return decode('');
    }
  }

  /** 清空存档（重新调查时调用） */
  static async clear(context: common.Context): Promise<void> {
    const pref = await SaveService.instance(context);
    if (pref === undefined) {
      return;
    }
    try {
      await pref.delete(SAVE_KEY);
      await pref.delete(AUTO_KEY);
      await pref.flush();
    } catch (error) {
      const err = error as BusinessError;
      console.error(`[SaveService] 清空存档失败: code=${err.code} message=${err.message}`);
    }
  }
}
