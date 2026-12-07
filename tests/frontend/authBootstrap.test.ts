import { waitForAuthPolicy } from '../../frontend/src/utils/authBootstrap';

describe('auth bootstrap', () => {
  it('retries failures until backend confirms login-free mode', async () => {
    const controller = new AbortController();
    const read = jest.fn().mockRejectedValueOnce(new Error('connection refused'))
      .mockRejectedValueOnce(new Error('proxy not ready'))
      .mockResolvedValueOnce({ skipAuth: true, localDesktopMode: true });
    const unavailable = jest.fn();
    await expect(waitForAuthPolicy(read, controller.signal, unavailable, 1))
      .resolves.toEqual({ skipAuth: true, localDesktopMode: true });
    expect(read).toHaveBeenCalledTimes(3);
    expect(unavailable).toHaveBeenCalledTimes(2);
  });
  it('does not infer desktop mode when a healthy backend requires login', async () => {
    const controller = new AbortController();
    const read = jest.fn().mockResolvedValue({ skipAuth: false });
    await expect(waitForAuthPolicy(read, controller.signal, jest.fn(), 1))
      .resolves.toEqual({ skipAuth: false });
  });
  it('cancels a pending retry when the component unmounts', async () => {
    const controller = new AbortController();
    const read = jest.fn().mockRejectedValue(new Error('offline'));
    await expect(waitForAuthPolicy(read, controller.signal, () => controller.abort(), 10000))
      .resolves.toBeUndefined();
    expect(read).toHaveBeenCalledTimes(1);
  });
});
