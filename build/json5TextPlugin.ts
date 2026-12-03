/** 将 JSON5 配置作为原始文本模块加载，解析与校验统一由引擎配置层负责。 */
export function json5TextPlugin() {
  return {
    name: 'rzmajiang-json5-text',
    enforce: 'pre' as const,
    transform(source: string, id: string) {
      const filePath = id.split('?', 1)[0];
      if (!filePath.endsWith('.json5')) return null;
      return {
        code: `export default ${JSON.stringify(source)};`,
        map: null,
      };
    },
  };
}
