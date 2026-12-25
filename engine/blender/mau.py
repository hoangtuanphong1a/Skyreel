"""Chỉnh màu như phim cho ảnh tuyến tính .npy của toa-nha.py: quầng sáng, AgX, tối góc, hạt. Chạy: python mau.py <.npy> <.jpg> [độ sáng]"""
import bpy, cv2, sys, numpy as np
a = np.load(sys.argv[1])[::-1]; h, w = a.shape[:2]; ev = float(sys.argv[3]) if len(sys.argv) > 3 else 0
a = a * 2 ** ev; s = np.clip(a - 1.1, 0, 12); gl = sum(k * cv2.GaussianBlur(s, (0, 0), w * r) for k, r in ((.10, .003), (.06, .012), (.035, .045)))
a = a + gl * np.array([1.05, .95, .8], 'f'); y, x = np.mgrid[0:h, 0:w]; a *= (1 - .30 * np.clip(((x / w - .5) ** 2 * 1.5 + (y / h - .52) ** 2 * 1.3) * 1.7, 0, 1) ** 1.2)[:, :, None].astype('f')
im = bpy.data.images.new('x', w, h, float_buffer=True); im.pixels.foreach_set(np.dstack([a, np.ones((h, w), 'f')])[::-1].astype('f').ravel()); S = bpy.context.scene; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.image_settings.file_format = 'PNG'; im.save_render(sys.argv[2] + '.png', scene=S)
b = cv2.imread(sys.argv[2] + '.png').astype('f') / 255; l = b.mean(2, keepdims=True); b = l + (b - l) * 1.18; b *= 1 + (1 - l) ** 3 * np.array([.05, .0, -.03]) ; b = np.clip(b, 0, 1); n = cv2.GaussianBlur(np.random.default_rng(1).normal(0, 1, (h, w)).astype('f'), (0, 0), .6); b += (n * .012 * (1 - l[:, :, 0] * .6))[:, :, None]; cv2.imwrite(sys.argv[2], np.clip(b * 255, 0, 255).astype('uint8'), [1, 95])
