import asyncio, sys
LISTEN_HOST, LISTEN_PORT, TARGET_PORT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
async def pipe(r, w):
    try:
        while data := await r.read(65536):
            w.write(data); await w.drain()
    except Exception: pass
    finally: w.close()
async def handle(cr, cw):
    tr, tw = await asyncio.open_connection('127.0.0.1', TARGET_PORT)
    await asyncio.gather(pipe(cr, tw), pipe(tr, cw))
async def main():
    srv = await asyncio.start_server(handle, LISTEN_HOST, LISTEN_PORT)
    async with srv: await srv.serve_forever()
asyncio.run(main())
