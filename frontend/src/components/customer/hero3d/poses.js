export function restPose(preset) {
  return preset === 'belt'
    ? [0.56, -0.36, 0.13]
    : preset === 'footwear'
      ? [0.32, -0.48, 0.09]
      : [0.125, -0.39, -0.045];
}
