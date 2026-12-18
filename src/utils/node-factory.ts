import { NodeProps } from '../interfaces/node-props';

const iconByService: Array<[RegExp, string]> = [
  [/dynamodb/i, 'fa-database'],
  [/s3/i, 'fa-hdd'],
  [/lambda/i, 'fa-bolt'],
  [/api gateway/i, 'fa-network-wired'],
  [/batch/i, 'fa-cogs'],
  [/redshift/i, 'fa-chart-bar'],
  [/sns/i, 'fa-comment-alt'],
];

export function styleAwsNode(node: NodeProps): NodeProps {
  const match = iconByService.find(([pattern]) => node.content && pattern.test(node.content));
  return match ? { ...node, iconCss: match[1] } : node;
}