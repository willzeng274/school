/* USER CODE BEGIN Header */
/**
  ******************************************************************************
  * @file           : main.c
  * @brief          : Main program body
  ******************************************************************************
  * @attention
  *
  * Copyright (c) 2026 STMicroelectronics.
  * All rights reserved.
  *
  * This software is licensed under terms that can be found in the LICENSE file
  * in the root directory of this software component.
  * If no LICENSE file comes with this software, it is provided AS-IS.
  *
  ******************************************************************************
  */
/* USER CODE END Header */
/* Includes ------------------------------------------------------------------*/
#include "main.h"

/* Private includes ----------------------------------------------------------*/
/* USER CODE BEGIN Includes */
#include <stdio.h>    /* FIX 7: added for sprintf */
#include <string.h>   /* FIX 7: added for strlen  */
/* USER CODE END Includes */

/* Private typedef -----------------------------------------------------------*/
/* USER CODE BEGIN PTD */

/* USER CODE END PTD */

/* Private define ------------------------------------------------------------*/
/* USER CODE BEGIN PD */

/* USER CODE END PD */

/* Private macro -------------------------------------------------------------*/
/* USER CODE BEGIN PM */

/* USER CODE END PM */

/* Private variables ---------------------------------------------------------*/
TIM_HandleTypeDef htim3;

UART_HandleTypeDef huart2;

/* USER CODE BEGIN PV */

/* USER CODE END PV */

/* Private function prototypes -----------------------------------------------*/
void SystemClock_Config(void);
static void MX_GPIO_Init(void);
static void MX_USART2_UART_Init(void);
static void MX_TIM3_Init(void);
/* USER CODE BEGIN PFP */
void HCSR04_TRIG_PULSE(void);   /* FIX 1: forward declaration at file scope */
/* USER CODE END PFP */

/* Private user code ---------------------------------------------------------*/
/* USER CODE BEGIN 0 */
volatile uint8_t hcsr04_Rx_flag = 0;
volatile uint8_t first_edge = 0;
volatile uint16_t time_edge1 = 0;
volatile uint16_t time_edge2 = 0;

/* FIX 10: bound how long we'll wait for an echo. The HC-SR04 datasheet's
 * own worst-case round trip (~4m range) is ~23ms; anything beyond that
 * means the ping failed (no object in range, absorbed/angled echo, or a
 * dropped/glitched edge) and must not be allowed to hang the program. */
#define HCSR04_TIMEOUT_MS   60u

/* FIX 11: same distance -> depth% calibration used in the main B3 project,
 * ported here so this rig validates the percentage math too, not just the
 * raw pulse width. TODO(measure): calibrate against the physical setup. */
#define HCSR04_EMPTY_DISTANCE_CM   20.0f
#define HCSR04_FULL_DISTANCE_CM     2.0f

static uint8_t Distance_ToPercent(float cm)
{
    if (cm >= HCSR04_EMPTY_DISTANCE_CM) return 0;
    if (cm <= HCSR04_FULL_DISTANCE_CM) return 99;
    float pct = (HCSR04_EMPTY_DISTANCE_CM - cm) * 99.0f /
                (HCSR04_EMPTY_DISTANCE_CM - HCSR04_FULL_DISTANCE_CM);
    if (pct < 0) pct = 0;
    if (pct > 99) pct = 99;
    return (uint8_t)pct;
}

/* FIX 12: safely abandon an in-flight capture and resynchronize the
 * channel before the next trigger. Without this, a late edge belonging to
 * a failed/timed-out cycle can arrive after we've already reset our
 * software state for the *next* cycle and get misinterpreted as belonging
 * to it, corrupting that reading. Stopping and restarting IC capture
 * clears any pending capture/interrupt for the channel. */
static void HCSR04_Resync(void)
{
    __disable_irq();
    HAL_TIM_IC_Stop_IT(&htim3, TIM_CHANNEL_2);
    first_edge = 0;
    hcsr04_Rx_flag = 0;
    __HAL_TIM_SET_COUNTER(&htim3, 0);
    HAL_TIM_IC_Start_IT(&htim3, TIM_CHANNEL_2);
    __enable_irq();
}

/* FIX 1: moved out of main() — nested functions are non-standard */
void HCSR04_TRIG_PULSE(void)
{
    HAL_GPIO_WritePin(HCSR04_TRIG_GPIO_Port, HCSR04_TRIG_Pin, GPIO_PIN_SET);
    for (int j = 0; j != 15; j = j + 1) {};
    HAL_GPIO_WritePin(HCSR04_TRIG_GPIO_Port, HCSR04_TRIG_Pin, GPIO_PIN_RESET);
}
/* USER CODE END 0 */

/**
  * @brief  The application entry point.
  * @retval int
  */
int main(void)
{

  /* USER CODE BEGIN 1 */
    uint16_t time_diff = 0;
    uint16_t distance  = 0;
    uint8_t  txd_msg_buffer[64] = {0};
  /* USER CODE END 1 */

  /* MCU Configuration--------------------------------------------------------*/

  /* Reset of all peripherals, Initializes the Flash interface and the Systick. */
  HAL_Init();

  /* USER CODE BEGIN Init */
  /* USER CODE END Init */

  /* Configure the system clock */
  SystemClock_Config();

  /* USER CODE BEGIN SysInit */
  /* USER CODE END SysInit */

  /* Initialize all configured peripherals */
  MX_GPIO_Init();
  MX_USART2_UART_Init();
  MX_TIM3_Init();
  /* USER CODE BEGIN 2 */

  /* FIX 8: removed redundant HAL_TIM_Base_Init() — already called inside MX_TIM3_Init() */
  HAL_TIM_Base_Start(&htim3);
  HAL_TIM_IC_Start_IT(&htim3, TIM_CHANNEL_2);
  /* USER CODE END 2 */

  /* Infinite loop */
  /* USER CODE BEGIN WHILE */
  /* FIX 9: removed orphaned HCSR04_TRIG_PULSE() call here — no capture was running yet */
  while (1)
  {
      hcsr04_Rx_flag = 0;
      first_edge     = 0;
      time_edge1     = 0;
      time_edge2     = 0;
      time_diff      = 0;
      distance       = 0;

      HCSR04_TRIG_PULSE();

      /* FIX 13: bounded wait instead of an unconditional spin. A single
       * failed echo (very common with these sensors) used to hang the
       * board forever here. */
      uint32_t wait_start = HAL_GetTick();
      uint8_t  timed_out = 0;
      while (hcsr04_Rx_flag == 0) {
          if ((uint32_t)(HAL_GetTick() - wait_start) >= HCSR04_TIMEOUT_MS) {
              timed_out = 1;
              break;
          }
      }

      if (timed_out) {
          HCSR04_Resync();
          sprintf((char *)txd_msg_buffer, " NO ECHO (timeout) - sensor did not respond\r\n");
          HAL_UART_Transmit(&huart2, txd_msg_buffer, strlen((char *)txd_msg_buffer), 100);
          HAL_Delay(100);
          continue;
      }

      /* FIX 3: compute pulse width from the two captured timer values */
      time_diff = time_edge2 - time_edge1;

      sprintf((char *)txd_msg_buffer, " Pulse Width (usec): %d \r\n", time_diff);
      HAL_UART_Transmit(&huart2, txd_msg_buffer, strlen((char *)txd_msg_buffer), 100); /* FIX 2: huart6 -> huart2 */

      /* FIX 4: HC-SR04 datasheet formula — divide µs pulse width by 58 to get cm */
      distance = time_diff / 58;

      sprintf((char *)txd_msg_buffer, " DISTANCE TO OBJECT: %d cm\r\n", distance);
      HAL_UART_Transmit(&huart2, txd_msg_buffer, strlen((char *)txd_msg_buffer), 100); /* FIX 2: huart6 -> huart2 */

      /* FIX 11 (cont.): report the same percent the main project would compute */
      uint8_t pct = Distance_ToPercent((float)distance);
      sprintf((char *)txd_msg_buffer, " RESERVOIR DEPTH: %u%%\r\n", pct);
      HAL_UART_Transmit(&huart2, txd_msg_buffer, strlen((char *)txd_msg_buffer), 100);

      HAL_Delay(200);
    /* USER CODE END WHILE */

    /* USER CODE BEGIN 3 */
  }
  /* USER CODE END 3 */
}

/**
  * @brief System Clock Configuration
  * @retval None
  */
void SystemClock_Config(void)
{
  RCC_OscInitTypeDef RCC_OscInitStruct = {0};
  RCC_ClkInitTypeDef RCC_ClkInitStruct = {0};

  /** Configure the main internal regulator output voltage
  */
  __HAL_RCC_PWR_CLK_ENABLE();
  __HAL_PWR_VOLTAGESCALING_CONFIG(PWR_REGULATOR_VOLTAGE_SCALE2);

  /** Initializes the RCC Oscillators according to the specified parameters
  * in the RCC_OscInitTypeDef structure.
  */
  RCC_OscInitStruct.OscillatorType = RCC_OSCILLATORTYPE_HSI;
  RCC_OscInitStruct.HSIState = RCC_HSI_ON;
  RCC_OscInitStruct.HSICalibrationValue = RCC_HSICALIBRATION_DEFAULT;
  RCC_OscInitStruct.PLL.PLLState = RCC_PLL_NONE;
  if (HAL_RCC_OscConfig(&RCC_OscInitStruct) != HAL_OK)
  {
    Error_Handler();
  }

  /** Initializes the CPU, AHB and APB buses clocks
  */
  RCC_ClkInitStruct.ClockType = RCC_CLOCKTYPE_HCLK|RCC_CLOCKTYPE_SYSCLK
                              |RCC_CLOCKTYPE_PCLK1|RCC_CLOCKTYPE_PCLK2;
  RCC_ClkInitStruct.SYSCLKSource = RCC_SYSCLKSOURCE_HSI;
  RCC_ClkInitStruct.AHBCLKDivider = RCC_SYSCLK_DIV1;
  RCC_ClkInitStruct.APB1CLKDivider = RCC_HCLK_DIV1;
  RCC_ClkInitStruct.APB2CLKDivider = RCC_HCLK_DIV1;

  if (HAL_RCC_ClockConfig(&RCC_ClkInitStruct, FLASH_LATENCY_0) != HAL_OK)
  {
    Error_Handler();
  }
}

/**
  * @brief TIM3 Initialization Function
  * @param None
  * @retval None
  */
static void MX_TIM3_Init(void)
{

  /* USER CODE BEGIN TIM3_Init 0 */

  /* USER CODE END TIM3_Init 0 */

  TIM_ClockConfigTypeDef sClockSourceConfig = {0};
  TIM_MasterConfigTypeDef sMasterConfig = {0};
  TIM_IC_InitTypeDef sConfigIC = {0};

  /* USER CODE BEGIN TIM3_Init 1 */

  /* USER CODE END TIM3_Init 1 */
  htim3.Instance = TIM3;
  htim3.Init.Prescaler = 16-1;
  htim3.Init.CounterMode = TIM_COUNTERMODE_UP;
  htim3.Init.Period = 65536-1;
  htim3.Init.ClockDivision = TIM_CLOCKDIVISION_DIV1;
  htim3.Init.AutoReloadPreload = TIM_AUTORELOAD_PRELOAD_DISABLE;
  if (HAL_TIM_Base_Init(&htim3) != HAL_OK)
  {
    Error_Handler();
  }
  sClockSourceConfig.ClockSource = TIM_CLOCKSOURCE_INTERNAL;
  if (HAL_TIM_ConfigClockSource(&htim3, &sClockSourceConfig) != HAL_OK)
  {
    Error_Handler();
  }
  if (HAL_TIM_IC_Init(&htim3) != HAL_OK)
  {
    Error_Handler();
  }
  sMasterConfig.MasterOutputTrigger = TIM_TRGO_RESET;
  sMasterConfig.MasterSlaveMode = TIM_MASTERSLAVEMODE_DISABLE;
  if (HAL_TIMEx_MasterConfigSynchronization(&htim3, &sMasterConfig) != HAL_OK)
  {
    Error_Handler();
  }
  sConfigIC.ICPolarity = TIM_INPUTCHANNELPOLARITY_BOTHEDGE;
  sConfigIC.ICSelection = TIM_ICSELECTION_DIRECTTI;
  sConfigIC.ICPrescaler = TIM_ICPSC_DIV1;
  sConfigIC.ICFilter = 0;
  if (HAL_TIM_IC_ConfigChannel(&htim3, &sConfigIC, TIM_CHANNEL_2) != HAL_OK)
  {
    Error_Handler();
  }
  /* USER CODE BEGIN TIM3_Init 2 */

  /* USER CODE END TIM3_Init 2 */

}

/**
  * @brief USART2 Initialization Function
  * @param None
  * @retval None
  */
static void MX_USART2_UART_Init(void)
{

  /* USER CODE BEGIN USART2_Init 0 */

  /* USER CODE END USART2_Init 0 */

  /* USER CODE BEGIN USART2_Init 1 */

  /* USER CODE END USART2_Init 1 */
  huart2.Instance = USART2;
  huart2.Init.BaudRate = 115200;
  huart2.Init.WordLength = UART_WORDLENGTH_8B;
  huart2.Init.StopBits = UART_STOPBITS_1;
  huart2.Init.Parity = UART_PARITY_NONE;
  huart2.Init.Mode = UART_MODE_TX_RX;
  huart2.Init.HwFlowCtl = UART_HWCONTROL_NONE;
  huart2.Init.OverSampling = UART_OVERSAMPLING_16;
  if (HAL_UART_Init(&huart2) != HAL_OK)
  {
    Error_Handler();
  }
  /* USER CODE BEGIN USART2_Init 2 */

  /* USER CODE END USART2_Init 2 */

}

/**
  * @brief GPIO Initialization Function
  * @param None
  * @retval None
  */
static void MX_GPIO_Init(void)
{
  GPIO_InitTypeDef GPIO_InitStruct = {0};
/* USER CODE BEGIN MX_GPIO_Init_1 */
/* USER CODE END MX_GPIO_Init_1 */

  /* GPIO Ports Clock Enable */
  __HAL_RCC_GPIOC_CLK_ENABLE();
  __HAL_RCC_GPIOH_CLK_ENABLE();
  __HAL_RCC_GPIOA_CLK_ENABLE();
  __HAL_RCC_GPIOB_CLK_ENABLE();

  /*Configure GPIO pin Output Level */
  HAL_GPIO_WritePin(LD2_GPIO_Port, LD2_Pin, GPIO_PIN_RESET);

  /*Configure GPIO pin Output Level */
  HAL_GPIO_WritePin(HCSR04_TRIG_GPIO_Port, HCSR04_TRIG_Pin, GPIO_PIN_RESET);

  /*Configure GPIO pin : B1_Pin */
  GPIO_InitStruct.Pin = B1_Pin;
  GPIO_InitStruct.Mode = GPIO_MODE_IT_FALLING;
  GPIO_InitStruct.Pull = GPIO_NOPULL;
  HAL_GPIO_Init(B1_GPIO_Port, &GPIO_InitStruct);

  /*Configure GPIO pin : LD2_Pin */
  GPIO_InitStruct.Pin = LD2_Pin;
  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;
  GPIO_InitStruct.Pull = GPIO_NOPULL;
  GPIO_InitStruct.Speed = GPIO_SPEED_FREQ_LOW;
  HAL_GPIO_Init(LD2_GPIO_Port, &GPIO_InitStruct);

  /*Configure GPIO pin : HCSR04_TRIG_Pin */
  GPIO_InitStruct.Pin = HCSR04_TRIG_Pin;
  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;
  GPIO_InitStruct.Pull = GPIO_NOPULL;
  GPIO_InitStruct.Speed = GPIO_SPEED_FREQ_LOW;
  HAL_GPIO_Init(HCSR04_TRIG_GPIO_Port, &GPIO_InitStruct);

/* USER CODE BEGIN MX_GPIO_Init_2 */
/* USER CODE END MX_GPIO_Init_2 */
}

/* USER CODE BEGIN 4 */
void HAL_TIM_IC_CaptureCallback(TIM_HandleTypeDef *htim)
{
    if (htim->Instance == TIM3)
    {
        /* FIX 5: compare against HAL_TIM_ACTIVE_CHANNEL_2 */
        if (htim->Channel == HAL_TIM_ACTIVE_CHANNEL_2)
        {
            if (first_edge == 0)
            {
                time_edge1 = HAL_TIM_ReadCapturedValue(htim, TIM_CHANNEL_2);
                first_edge = 1;
            }
            else
            {
                time_edge2 = HAL_TIM_ReadCapturedValue(htim, TIM_CHANNEL_2);
                __HAL_TIM_SET_COUNTER(htim, 0);
                hcsr04_Rx_flag = 1;
            }
        }
    }
}
/* USER CODE END 4 */

/**
  * @brief  This function is executed in case of error occurrence.
  * @retval None
  */
void Error_Handler(void)
{
  /* USER CODE BEGIN Error_Handler_Debug */
  __disable_irq();
  while (1)
  {
  }
  /* USER CODE END Error_Handler_Debug */
}

#ifdef  USE_FULL_ASSERT
/**
  * @brief  Reports the name of the source file and the source line number
  *         where the assert_param error has occurred.
  * @param  file: pointer to the source file name
  * @param  line: assert_param error line source number
  * @retval None
  */
void assert_failed(uint8_t *file, uint32_t line)
{
  /* USER CODE BEGIN 6 */
  /* USER CODE END 6 */
}
#endif /* USE_FULL_ASSERT */
