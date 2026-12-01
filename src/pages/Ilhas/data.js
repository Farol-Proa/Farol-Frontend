export const NODE_WIDTH = 248;

export function obterOrigemConexao(state) {
  return state.connection.fromHandle?.nodeId ?? state.connectionClickStartHandle?.nodeId;
}
