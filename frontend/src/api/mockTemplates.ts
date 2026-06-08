import type { Template } from '../types';

export const mockTemplates: Template[] = [
  {
    id: 1,
    title: '问候语',
    body: '您好，感谢您联系我们的客服团队。很高兴为您服务，请问有什么可以帮您的？',
    category: '通用',
  },
  {
    id: 2,
    title: '问题已收到',
    body: '您好，我们已经收到您的问题，正在为您处理中。我们会尽快给您回复，请您耐心等待。',
    category: '通用',
  },
  {
    id: 3,
    title: '需要更多信息',
    body: '您好，为了更好地帮您解决问题，我们需要您提供以下信息：\n1. \n2. \n\n请您补充一下，谢谢！',
    category: '通用',
  },
  {
    id: 4,
    title: '问题已解决',
    body: '您好，您反馈的问题我们已经解决。请问您还有其他问题吗？如果问题已解决，麻烦您对我们的服务进行评价，感谢您的支持！',
    category: '通用',
  },
  {
    id: 5,
    title: '登录问题回复',
    body: '您好，关于您反馈的登录问题，请尝试以下方法：\n1. 清除浏览器缓存和 Cookie\n2. 尝试使用其他浏览器登录\n3. 确认账号密码是否正确\n\n如果以上方法都不行，请告知我们，我们会进一步帮您排查。',
    category: '技术问题',
  },
  {
    id: 6,
    title: '退款说明',
    body: '您好，关于退款问题：\n- 退款申请提交后，我们会在1-3个工作日内审核\n- 审核通过后，款项会在3-7个工作日内原路退回\n- 具体到账时间以您的支付方式为准\n\n请您耐心等待，如有问题随时联系我们。',
    category: '支付问题',
  },
  {
    id: 7,
    title: '感谢评价',
    body: '非常感谢您的评价和反馈！您的满意是我们最大的动力，我们会继续努力为您提供更好的服务。祝您生活愉快！',
    category: '通用',
  },
];

export const mockTemplatesApi = {
  getTemplates: async (): Promise<Template[]> => {
    return mockTemplates;
  },

  getTemplate: async (id: number): Promise<Template | undefined> => {
    return mockTemplates.find((t) => t.id === id);
  },
};
