export function modelGpu(value = 'cpu') {
  switch (value.trim().toLowerCase()) {
    case 'cpu':
      return false
    case 'auto':
      return 'auto'
    case 'cuda':
      return 'cuda'
    case 'vulkan':
      return 'vulkan'
    case 'metal':
      return 'metal'
    default:
      throw new Error('TOPICAL_GPU must be cpu, auto, cuda, vulkan or metal')
  }
}
