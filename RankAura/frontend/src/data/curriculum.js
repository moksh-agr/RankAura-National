// Helper to generate massive lists of Leetcode-style questions
const generateQuestions = (domainPrefix, startIdx, count) => {
  return Array.from({ length: count }).map((_, i) => {
    const num = startIdx + i
    const difficulty = num % 5 === 0 ? 'Hard' : (num % 2 === 0 ? 'Medium' : 'Easy')
    const points = difficulty === 'Hard' ? 40 : (difficulty === 'Medium' ? 20 : 10)
    
    return {
      id: `${domainPrefix}-challenge-${num}`,
      title: `${num}. Advanced ${domainPrefix.toUpperCase()} Challenge ${num}`,
      difficulty,
      points,
      description: `This is a generated competitive problem for ${domainPrefix.toUpperCase()}. You are tasked with optimizing a highly complex algorithmic constraint. Ensure your solution passes all edge cases in O(N) time complexity and O(1) space.`,
      examples: [
        { input: `data = [${num}, ${num*2}, ${num*3}]`, output: `[${num*3}, ${num*2}, ${num}]`, explanation: 'The data is correctly processed and reversed according to the domain logic.' }
      ],
      constraints: [
        `1 <= data.length <= 10^5`,
        `-10^9 <= data[i] <= 10^9`
      ],
      starterCode: {
        java: `class Solution {\n    public void solveChallenge${num}() {\n        // Your optimized code here\n    }\n}`,
        cpp: `class Solution {\npublic:\n    void solveChallenge${num}() {\n        // Your optimized code here\n    }\n};`,
        c: `void solveChallenge${num}() {\n    // Your optimized code here\n}`
      }
    }
  })
}

export const DOMAIN_PROBLEMS = {
  dsa: [
    {
      id: 'two-sum',
      title: '1. Two Sum',
      difficulty: 'Easy',
      points: 10,
      description: 'Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`. You may assume that each input would have exactly one solution, and you may not use the same element twice.',
      examples: [
        { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].' }
      ],
      constraints: [
        '2 <= nums.length <= 10^4',
        '-10^9 <= nums[i] <= 10^9',
        '-10^9 <= target <= 10^9'
      ],
      starterCode: {
        java: 'class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        \n    }\n}',
        cpp: 'class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        \n    }\n};',
        c: 'int* twoSum(int* nums, int numsSize, int target, int* returnSize) {\n    \n}'
      }
    },
    {
      id: 'reverse-linked-list',
      title: '2. Reverse Linked List',
      difficulty: 'Medium',
      points: 20,
      description: 'Given the head of a singly linked list, reverse the list, and return the reversed list.',
      examples: [
        { input: 'head = [1,2,3,4,5]', output: '[5,4,3,2,1]', explanation: 'The linked list is reversed completely.' }
      ],
      constraints: [
        'The number of nodes in the list is the range [0, 5000].',
        '-5000 <= Node.val <= 5000'
      ],
      starterCode: {
        java: 'class Solution {\n    public ListNode reverseList(ListNode head) {\n        \n    }\n}',
        cpp: 'class Solution {\npublic:\n    ListNode* reverseList(ListNode* head) {\n        \n    }\n};',
        c: 'struct ListNode* reverseList(struct ListNode* head) {\n    \n}'
      }
    },
    ...generateQuestions('dsa', 3, 58) // Adds 58 more problems to reach 60
  ],
  frontend: [
    {
      id: 'implement-debounce',
      title: '1. Implement Debounce',
      difficulty: 'Medium',
      points: 20,
      description: 'Given a function `fn` and a time in milliseconds `t`, return a debounced version of that function. (Note: Since we enforce C/C++/Java, simulate the event loop logic algorithmically).',
      examples: [], constraints: [],
      starterCode: {
        java: 'class Solution {\n    public void debounce() {\n        // Algorithmic implementation\n    }\n}',
        cpp: 'class Solution {\npublic:\n    void debounce() {\n        \n    }\n};',
        c: 'void debounce() {\n    \n}'
      }
    },
    ...generateQuestions('frontend', 2, 59)
  ],
  backend: [
    {
      id: 'lru-cache',
      title: '1. LRU Cache',
      difficulty: 'Hard',
      points: 40,
      description: 'Design a data structure that follows the constraints of a Least Recently Used (LRU) cache. Implement the `LRUCache` class.',
      examples: [], constraints: [],
      starterCode: {
        java: 'class LRUCache {\n    public LRUCache(int capacity) {\n        \n    }\n    public int get(int key) {\n        return -1;\n    }\n    public void put(int key, int value) {\n        \n    }\n}',
        cpp: 'class LRUCache {\npublic:\n    LRUCache(int capacity) {\n        \n    }\n    int get(int key) {\n        return -1;\n    }\n    void put(int key, int value) {\n        \n    }\n};',
        c: 'typedef struct {\n    \n} LRUCache;\n\nLRUCache* lRUCacheCreate(int capacity) {\n    return NULL;\n}\n\nint lRUCacheGet(LRUCache* obj, int key) {\n  return -1;\n}\n\nvoid lRUCachePut(LRUCache* obj, int key, int value) {\n  \n}'
      }
    },
    ...generateQuestions('backend', 2, 59)
  ],
  'ai-ml': [
    ...generateQuestions('ai-ml', 1, 60)
  ],
  'system-design': [
    ...generateQuestions('system-design', 1, 60)
  ]
}
