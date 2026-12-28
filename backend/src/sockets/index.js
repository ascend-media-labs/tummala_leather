export function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    socket.on('join:admin', () => {
      socket.join('admin-room');
    });

    socket.on('join:order', (orderId) => {
      if (orderId) {
        socket.join(`order:${orderId}`);
      }
    });
  });
}
