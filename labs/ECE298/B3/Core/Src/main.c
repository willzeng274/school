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
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
/* USER CODE END Includes */

/* Private typedef -----------------------------------------------------------*/
/* USER CODE BEGIN PTD */
typedef enum {
    SYS_SETUP_MODE = 0,
    SYS_SETUP_COMPLETE,
    SYS_RUN_MODE,
    SYS_FINISHED,
    SYS_EMPTY_RESERVOIR_ERROR
} SystemState;

typedef enum {
    PIPE_NONE = 0,
    PIPE_INLET,
    PIPE_ZONE1,
    PIPE_ZONE2,
    PIPE_ZONE3
} Pipeline;

typedef struct {
    uint8_t inlet_pwm_option;      /* 0..3, 0 = manual pot */
    uint8_t zone_order[3];         /* zone_order[i] = which zone (1..3) runs in slot i */
    uint8_t zone_pwm_option[3];    /* pwm option (1..3) for the zone running in slot i */

    uint8_t inlet_start_hour, inlet_stop_hour;
    uint8_t zone_start_hour[3], zone_stop_hour[3]; /* indexed by slot i (0=first .. 2=third) */

    uint8_t configured; /* 1 once setup has completed validation */
} SystemConfig;

typedef struct {
    uint8_t  hour;
    Pipeline pipeline;      /* PIPE_NONE if nothing was active */
    uint8_t  pwm_percent;   /* commanded duty, 0 if pipeline == PIPE_NONE */
    uint16_t rpm;           /* measured RPM, 0 if motor off */
    uint8_t  depth_percent; /* reservoir depth 0..99 */
    uint8_t  valid;
} StatusRecord;

typedef enum { RPMPH_SETTLING, RPMPH_MEASURING } RpmPhase;
typedef enum { PPH_IDLE, PPH_SETTLING, PPH_ACTIVE } PipelinePhase;
/* USER CODE END PTD */

/* Private define ------------------------------------------------------------*/
/* USER CODE BEGIN PD */
/* Actual APB1 timer tick, not the 1us a "PSC=84-1" comment would imply —
 * this project runs HSI @16MHz with no PLL, so real tick = 84/16e6 = 5.25us. */
#define TIM5_TICK_US            5.25f

#define SERVO_ARR_TICKS          19999u
#define MOTOR_ARR_TICKS           1999u

#define SERVO_PULSE_MIN_US        500.0f
#define SERVO_PULSE_MAX_US       2500.0f
#define SERVO_US_TO_TICKS(us)    ((uint32_t)((us) / TIM5_TICK_US))

#define SERVO_POS_INLET   SERVO_US_TO_TICKS(500.0f)
#define SERVO_POS_ZONE1   SERVO_US_TO_TICKS(1166.0f)
#define SERVO_POS_ZONE2   SERVO_US_TO_TICKS(1833.0f)
#define SERVO_POS_ZONE3   SERVO_US_TO_TICKS(2500.0f)

#define SERVO_SETTLE_MS            400u  /* TODO(measure): tune settle time */

#define HCSR04_EMPTY_DISTANCE_CM   20.0f
#define HCSR04_FULL_DISTANCE_CM     2.0f
#define HCSR04_TIMEOUT_MS            60u  /* abandon a stuck attempt, no resync/log */
#define HCSR04_PERIOD_MS            300u  /* measurement cadence */

#define RESERVOIR_FULL_PERCENT        90u

#define RPM_PULSES_PER_REV           20u
#define RPM_SETTLE_MS               1500u /* discard ticks after a PWM/dir change */
#define RPM_MEASURE_MS               1000u /* real-time measurement window */

#define SIM_MS_PER_HOUR             12000u
#define SIM_HOURS_PER_DAY              24u
/* USER CODE END PD */

/* Private macro -------------------------------------------------------------*/
/* USER CODE BEGIN PM */

/* USER CODE END PM */

/* Private variables ---------------------------------------------------------*/
ADC_HandleTypeDef hadc1;

TIM_HandleTypeDef htim2;
TIM_HandleTypeDef htim3;
TIM_HandleTypeDef htim5;
TIM_HandleTypeDef htim9;
TIM_HandleTypeDef htim10;

UART_HandleTypeDef huart2;

/* USER CODE BEGIN PV */
static const uint8_t kPwmOptionPercent[4] = {0, 70, 85, 99};

static SystemState   sys_state = SYS_SETUP_MODE;
static SystemConfig  cfg;

static volatile uint32_t rpm_tick_count = 0;
static volatile uint8_t  b1_pressed_flag = 0;

/* HCSR04 capture state (written from ISR context) */
static volatile uint32_t echo_rise_tick = 0;
static volatile uint32_t echo_pulse_ticks = 0;
static volatile uint8_t  echo_edge_is_rising_next = 1;
static volatile uint8_t  echo_new_sample = 0;
static volatile uint8_t  echo_measurement_pending = 0;
static uint32_t          echo_measurement_start_tick = 0;

static uint8_t  water_depth_percent = 0;
static uint16_t current_rpm = 0;

static RpmPhase  rpm_phase = RPMPH_SETTLING;
static uint32_t  rpm_phase_start_tick = 0;
static uint32_t  rpm_window_start_count = 0;

static PipelinePhase pipeline_phase = PPH_IDLE;
static uint32_t       pipeline_settle_start = 0;
static Pipeline        active_pipeline = PIPE_NONE;
static uint8_t          active_pwm_percent = 0;
static uint8_t          reservoir_was_filled = 0;

static uint32_t run_start_tick = 0;
static int32_t  last_reported_hour = -1;
static uint32_t hcsr04_last_trigger_tick = 0;
static uint32_t ld2_flash_tick = 0;
static uint32_t rgb_flash_tick = 0;

static StatusRecord current_hour_record;
/* USER CODE END PV */

/* Private function prototypes -----------------------------------------------*/
void SystemClock_Config(void);
static void MX_GPIO_Init(void);
static void MX_USART2_UART_Init(void);
static void MX_ADC1_Init(void);
static void MX_TIM2_Init(void);
static void MX_TIM3_Init(void);
static void MX_TIM5_Init(void);
static void MX_TIM9_Init(void);
static void MX_TIM10_Init(void);
/* USER CODE BEGIN PFP */
static void App_Init(void);
static void App_Loop(void);
/* USER CODE END PFP */

/* Private user code ---------------------------------------------------------*/
/* USER CODE BEGIN 0 */

/* USER CODE END 0 */

/**
  * @brief  The application entry point.
  * @retval int
  */
int main(void)
{

  /* USER CODE BEGIN 1 */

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
  MX_ADC1_Init();
  MX_TIM2_Init();
  MX_TIM3_Init();
  MX_TIM5_Init();
  MX_TIM9_Init();
  MX_TIM10_Init();
  /* USER CODE BEGIN 2 */
  App_Init();
  /* USER CODE END 2 */

  /* Infinite loop */
  /* USER CODE BEGIN WHILE */
  while (1)
  {
    App_Loop();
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
  * @brief ADC1 Initialization Function
  * @param None
  * @retval None
  */
static void MX_ADC1_Init(void)
{

  /* USER CODE BEGIN ADC1_Init 0 */

  /* USER CODE END ADC1_Init 0 */

  ADC_ChannelConfTypeDef sConfig = {0};

  /* USER CODE BEGIN ADC1_Init 1 */

  /* USER CODE END ADC1_Init 1 */

  /** Configure the global features of the ADC (Clock, Resolution, Data Alignment and number of conversion)
  */
  hadc1.Instance = ADC1;
  hadc1.Init.ClockPrescaler = ADC_CLOCK_SYNC_PCLK_DIV2;
  hadc1.Init.Resolution = ADC_RESOLUTION_12B;
  hadc1.Init.ScanConvMode = DISABLE;
  hadc1.Init.ContinuousConvMode = DISABLE;
  hadc1.Init.DiscontinuousConvMode = DISABLE;
  hadc1.Init.ExternalTrigConvEdge = ADC_EXTERNALTRIGCONVEDGE_NONE;
  hadc1.Init.ExternalTrigConv = ADC_SOFTWARE_START;
  hadc1.Init.DataAlign = ADC_DATAALIGN_RIGHT;
  hadc1.Init.NbrOfConversion = 1;
  hadc1.Init.DMAContinuousRequests = DISABLE;
  hadc1.Init.EOCSelection = ADC_EOC_SINGLE_CONV;
  if (HAL_ADC_Init(&hadc1) != HAL_OK)
  {
    Error_Handler();
  }

  /** Configure for the selected ADC regular channel its corresponding rank in the sequencer and its sample time.
  */
  sConfig.Channel = ADC_CHANNEL_9;
  sConfig.Rank = 1;
  sConfig.SamplingTime = ADC_SAMPLETIME_3CYCLES;
  if (HAL_ADC_ConfigChannel(&hadc1, &sConfig) != HAL_OK)
  {
    Error_Handler();
  }
  /* USER CODE BEGIN ADC1_Init 2 */

  /* USER CODE END ADC1_Init 2 */

}

/**
  * @brief TIM2 Initialization Function
  * @param None
  * @retval None
  */
static void MX_TIM2_Init(void)
{

  /* USER CODE BEGIN TIM2_Init 0 */

  /* USER CODE END TIM2_Init 0 */

  TIM_ClockConfigTypeDef sClockSourceConfig = {0};
  TIM_MasterConfigTypeDef sMasterConfig = {0};
  TIM_OC_InitTypeDef sConfigOC = {0};

  /* USER CODE BEGIN TIM2_Init 1 */

  /* USER CODE END TIM2_Init 1 */
  htim2.Instance = TIM2;
  htim2.Init.Prescaler = 84-1;
  htim2.Init.CounterMode = TIM_COUNTERMODE_UP;
  htim2.Init.Period = 20000-1;
  htim2.Init.ClockDivision = TIM_CLOCKDIVISION_DIV1;
  htim2.Init.AutoReloadPreload = TIM_AUTORELOAD_PRELOAD_ENABLE;
  if (HAL_TIM_Base_Init(&htim2) != HAL_OK)
  {
    Error_Handler();
  }
  sClockSourceConfig.ClockSource = TIM_CLOCKSOURCE_INTERNAL;
  if (HAL_TIM_ConfigClockSource(&htim2, &sClockSourceConfig) != HAL_OK)
  {
    Error_Handler();
  }
  if (HAL_TIM_PWM_Init(&htim2) != HAL_OK)
  {
    Error_Handler();
  }
  sMasterConfig.MasterOutputTrigger = TIM_TRGO_RESET;
  sMasterConfig.MasterSlaveMode = TIM_MASTERSLAVEMODE_DISABLE;
  if (HAL_TIMEx_MasterConfigSynchronization(&htim2, &sMasterConfig) != HAL_OK)
  {
    Error_Handler();
  }
  sConfigOC.OCMode = TIM_OCMODE_PWM1;
  sConfigOC.Pulse = 0;
  sConfigOC.OCPolarity = TIM_OCPOLARITY_HIGH;
  sConfigOC.OCFastMode = TIM_OCFAST_DISABLE;
  if (HAL_TIM_PWM_ConfigChannel(&htim2, &sConfigOC, TIM_CHANNEL_1) != HAL_OK)
  {
    Error_Handler();
  }
  /* USER CODE BEGIN TIM2_Init 2 */

  /* USER CODE END TIM2_Init 2 */
  HAL_TIM_MspPostInit(&htim2);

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
  TIM_OC_InitTypeDef sConfigOC = {0};

  /* USER CODE BEGIN TIM3_Init 1 */

  /* USER CODE END TIM3_Init 1 */
  htim3.Instance = TIM3;
  htim3.Init.Prescaler = 16-1;
  htim3.Init.CounterMode = TIM_COUNTERMODE_UP;
  htim3.Init.Period = 2000-1;
  htim3.Init.ClockDivision = TIM_CLOCKDIVISION_DIV1;
  htim3.Init.AutoReloadPreload = TIM_AUTORELOAD_PRELOAD_ENABLE;
  if (HAL_TIM_Base_Init(&htim3) != HAL_OK)
  {
    Error_Handler();
  }
  sClockSourceConfig.ClockSource = TIM_CLOCKSOURCE_INTERNAL;
  if (HAL_TIM_ConfigClockSource(&htim3, &sClockSourceConfig) != HAL_OK)
  {
    Error_Handler();
  }
  if (HAL_TIM_PWM_Init(&htim3) != HAL_OK)
  {
    Error_Handler();
  }
  sMasterConfig.MasterOutputTrigger = TIM_TRGO_RESET;
  sMasterConfig.MasterSlaveMode = TIM_MASTERSLAVEMODE_DISABLE;
  if (HAL_TIMEx_MasterConfigSynchronization(&htim3, &sMasterConfig) != HAL_OK)
  {
    Error_Handler();
  }
  sConfigOC.OCMode = TIM_OCMODE_PWM1;
  sConfigOC.Pulse = 0;
  sConfigOC.OCPolarity = TIM_OCPOLARITY_HIGH;
  sConfigOC.OCFastMode = TIM_OCFAST_DISABLE;
  if (HAL_TIM_PWM_ConfigChannel(&htim3, &sConfigOC, TIM_CHANNEL_1) != HAL_OK)
  {
    Error_Handler();
  }
  if (HAL_TIM_PWM_ConfigChannel(&htim3, &sConfigOC, TIM_CHANNEL_3) != HAL_OK)
  {
    Error_Handler();
  }
  /* USER CODE BEGIN TIM3_Init 2 */

  /* USER CODE END TIM3_Init 2 */
  HAL_TIM_MspPostInit(&htim3);

}

/**
  * @brief TIM5 Initialization Function
  * @param None
  * @retval None
  */
static void MX_TIM5_Init(void)
{

  /* USER CODE BEGIN TIM5_Init 0 */

  /* USER CODE END TIM5_Init 0 */

  TIM_ClockConfigTypeDef sClockSourceConfig = {0};
  TIM_MasterConfigTypeDef sMasterConfig = {0};
  TIM_IC_InitTypeDef sConfigIC = {0};

  /* USER CODE BEGIN TIM5_Init 1 */

  /* USER CODE END TIM5_Init 1 */
  htim5.Instance = TIM5;
  htim5.Init.Prescaler = 84-1;
  htim5.Init.CounterMode = TIM_COUNTERMODE_UP;
  htim5.Init.Period = 4294967295;
  htim5.Init.ClockDivision = TIM_CLOCKDIVISION_DIV1;
  htim5.Init.AutoReloadPreload = TIM_AUTORELOAD_PRELOAD_DISABLE;
  if (HAL_TIM_Base_Init(&htim5) != HAL_OK)
  {
    Error_Handler();
  }
  sClockSourceConfig.ClockSource = TIM_CLOCKSOURCE_INTERNAL;
  if (HAL_TIM_ConfigClockSource(&htim5, &sClockSourceConfig) != HAL_OK)
  {
    Error_Handler();
  }
  if (HAL_TIM_IC_Init(&htim5) != HAL_OK)
  {
    Error_Handler();
  }
  sMasterConfig.MasterOutputTrigger = TIM_TRGO_RESET;
  sMasterConfig.MasterSlaveMode = TIM_MASTERSLAVEMODE_DISABLE;
  if (HAL_TIMEx_MasterConfigSynchronization(&htim5, &sMasterConfig) != HAL_OK)
  {
    Error_Handler();
  }
  sConfigIC.ICPolarity = TIM_INPUTCHANNELPOLARITY_BOTHEDGE;
  sConfigIC.ICSelection = TIM_ICSELECTION_DIRECTTI;
  sConfigIC.ICPrescaler = TIM_ICPSC_DIV1;
  sConfigIC.ICFilter = 0;
  if (HAL_TIM_IC_ConfigChannel(&htim5, &sConfigIC, TIM_CHANNEL_2) != HAL_OK)
  {
    Error_Handler();
  }
  /* USER CODE BEGIN TIM5_Init 2 */

  /* USER CODE END TIM5_Init 2 */

}

/**
  * @brief TIM9 Initialization Function
  * @param None
  * @retval None
  */
static void MX_TIM9_Init(void)
{

  /* USER CODE BEGIN TIM9_Init 0 */

  /* USER CODE END TIM9_Init 0 */

  TIM_ClockConfigTypeDef sClockSourceConfig = {0};

  /* USER CODE BEGIN TIM9_Init 1 */

  /* USER CODE END TIM9_Init 1 */
  htim9.Instance = TIM9;
  htim9.Init.Prescaler = 8400-1;
  htim9.Init.CounterMode = TIM_COUNTERMODE_UP;
  htim9.Init.Period = 10000-1;
  htim9.Init.ClockDivision = TIM_CLOCKDIVISION_DIV1;
  htim9.Init.AutoReloadPreload = TIM_AUTORELOAD_PRELOAD_DISABLE;
  if (HAL_TIM_Base_Init(&htim9) != HAL_OK)
  {
    Error_Handler();
  }
  sClockSourceConfig.ClockSource = TIM_CLOCKSOURCE_INTERNAL;
  if (HAL_TIM_ConfigClockSource(&htim9, &sClockSourceConfig) != HAL_OK)
  {
    Error_Handler();
  }
  /* USER CODE BEGIN TIM9_Init 2 */

  /* USER CODE END TIM9_Init 2 */

}

/**
  * @brief TIM10 Initialization Function
  * @param None
  * @retval None
  */
static void MX_TIM10_Init(void)
{

  /* USER CODE BEGIN TIM10_Init 0 */

  /* USER CODE END TIM10_Init 0 */

  /* USER CODE BEGIN TIM10_Init 1 */

  /* USER CODE END TIM10_Init 1 */
  htim10.Instance = TIM10;
  htim10.Init.Prescaler = 8400-1;
  htim10.Init.CounterMode = TIM_COUNTERMODE_UP;
  htim10.Init.Period = 2500-1;
  htim10.Init.ClockDivision = TIM_CLOCKDIVISION_DIV1;
  htim10.Init.AutoReloadPreload = TIM_AUTORELOAD_PRELOAD_DISABLE;
  if (HAL_TIM_Base_Init(&htim10) != HAL_OK)
  {
    Error_Handler();
  }
  /* USER CODE BEGIN TIM10_Init 2 */

  /* USER CODE END TIM10_Init 2 */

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
  HAL_GPIO_WritePin(GPIOA, LD2_Pin|BLU_Pin|GRN_Pin|RED_Pin, GPIO_PIN_RESET);

  /*Configure GPIO pin Output Level */
  HAL_GPIO_WritePin(GPIOB, HCSR04_TRIG_Pin|RGB_EXIT_Pin|DIGIT_A0_Pin|DIGIT_A1_Pin
                          |DIGIT_A2_Pin|DIGIT_A3_Pin, GPIO_PIN_RESET);

  /*Configure GPIO pin Output Level */
  HAL_GPIO_WritePin(GPIOC, DIGIT_B3_Pin|DIGIT_B0_Pin|DIGIT_B1_Pin|DIGIT_B2_Pin, GPIO_PIN_RESET);

  /*Configure GPIO pin : B1_Pin */
  GPIO_InitStruct.Pin = B1_Pin;
  GPIO_InitStruct.Mode = GPIO_MODE_IT_FALLING;
  GPIO_InitStruct.Pull = GPIO_NOPULL;
  HAL_GPIO_Init(B1_GPIO_Port, &GPIO_InitStruct);

  /*Configure GPIO pins : LD2_Pin BLU_Pin GRN_Pin RED_Pin */
  GPIO_InitStruct.Pin = LD2_Pin|BLU_Pin|GRN_Pin|RED_Pin;
  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;
  GPIO_InitStruct.Pull = GPIO_NOPULL;
  GPIO_InitStruct.Speed = GPIO_SPEED_FREQ_LOW;
  HAL_GPIO_Init(GPIOA, &GPIO_InitStruct);

  /*Configure GPIO pin : RPM_TICK_Pin */
  GPIO_InitStruct.Pin = RPM_TICK_Pin;
  GPIO_InitStruct.Mode = GPIO_MODE_IT_RISING;
  GPIO_InitStruct.Pull = GPIO_NOPULL;
  HAL_GPIO_Init(RPM_TICK_GPIO_Port, &GPIO_InitStruct);

  /*Configure GPIO pins : HCSR04_TRIG_Pin RGB_EXIT_Pin DIGIT_A0_Pin DIGIT_A1_Pin
                           DIGIT_A2_Pin DIGIT_A3_Pin */
  GPIO_InitStruct.Pin = HCSR04_TRIG_Pin|RGB_EXIT_Pin|DIGIT_A0_Pin|DIGIT_A1_Pin
                          |DIGIT_A2_Pin|DIGIT_A3_Pin;
  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;
  GPIO_InitStruct.Pull = GPIO_NOPULL;
  GPIO_InitStruct.Speed = GPIO_SPEED_FREQ_LOW;
  HAL_GPIO_Init(GPIOB, &GPIO_InitStruct);

  /*Configure GPIO pins : DIGIT_B3_Pin DIGIT_B0_Pin DIGIT_B1_Pin DIGIT_B2_Pin */
  GPIO_InitStruct.Pin = DIGIT_B3_Pin|DIGIT_B0_Pin|DIGIT_B1_Pin|DIGIT_B2_Pin;
  GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;
  GPIO_InitStruct.Pull = GPIO_NOPULL;
  GPIO_InitStruct.Speed = GPIO_SPEED_FREQ_LOW;
  HAL_GPIO_Init(GPIOC, &GPIO_InitStruct);

  /* EXTI interrupt init*/
  HAL_NVIC_SetPriority(EXTI2_IRQn, 0, 0);
  HAL_NVIC_EnableIRQ(EXTI2_IRQn);

  HAL_NVIC_SetPriority(EXTI15_10_IRQn, 0, 0);
  HAL_NVIC_EnableIRQ(EXTI15_10_IRQn);

/* USER CODE BEGIN MX_GPIO_Init_2 */
/* USER CODE END MX_GPIO_Init_2 */
}

/* USER CODE BEGIN 4 */

int __io_putchar(int ch)
{
    uint8_t c = (uint8_t)ch;
    HAL_UART_Transmit(&huart2, &c, 1, HAL_MAX_DELAY);
    return ch;
}

int __io_getchar(void)
{
    uint8_t c = 0;
    HAL_UART_Receive(&huart2, &c, 1, HAL_MAX_DELAY);
    return c;
}

static uint8_t UART_ReadLine(char *buf, uint8_t maxlen)
{
    uint8_t idx = 0;
    for (;;) {
        uint8_t c;
        if (HAL_UART_Receive(&huart2, &c, 1, HAL_MAX_DELAY) != HAL_OK) {
            continue;
        }
        if (c == '\r' || c == '\n') {
            if (idx == 0) continue; /* ignore stray CR/LF */
            buf[idx] = '\0';
            printf("\r\n");
            return idx;
        } else if (c == 0x08 || c == 0x7F) { /* backspace/delete */
            if (idx > 0) {
                idx--;
                printf("\x08 \x08");
            }
        } else if (idx < maxlen - 1 && c >= 0x20 && c < 0x7F) {
            buf[idx++] = (char)c;
            __io_putchar(c);
        }
    }
}

static long UART_PromptInt(const char *prompt, long minv, long maxv)
{
    char line[16];
    for (;;) {
        printf("%s", prompt);
        UART_ReadLine(line, sizeof(line));
        char *end;
        long v = strtol(line, &end, 10);
        if (end == line || *end != '\0' || v < minv || v > maxv) {
            printf("  Invalid entry, expected an integer %ld..%ld.\r\n", minv, maxv);
            continue;
        }
        return v;
    }
}

static void Motor_Stop(void)
{
    __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_1, 0);
    __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_3, 0);
}

/* is_inlet_dir selects which of the two PWM channels is driven; the two
 * directions are wired opposite to each other. */
static void Motor_SetDuty(uint8_t percent, uint8_t is_inlet_dir)
{
    if (percent > 100) percent = 100;
    uint32_t ccr = ((uint32_t)percent * (MOTOR_ARR_TICKS + 1)) / 100;
    if (is_inlet_dir) {
        __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_1, ccr);
        __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_3, 0);
    } else {
        __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_3, ccr);
        __HAL_TIM_SET_COMPARE(&htim3, TIM_CHANNEL_1, 0);
    }
}

static void Servo_MoveTo(Pipeline p)
{
    uint32_t ticks;
    switch (p) {
        case PIPE_INLET: ticks = SERVO_POS_INLET; break;
        case PIPE_ZONE1: ticks = SERVO_POS_ZONE1; break;
        case PIPE_ZONE2: ticks = SERVO_POS_ZONE2; break;
        case PIPE_ZONE3: ticks = SERVO_POS_ZONE3; break;
        default:         ticks = SERVO_POS_INLET; break;
    }
    __HAL_TIM_SET_COMPARE(&htim2, TIM_CHANNEL_1, ticks);
}

static void RGB_Set(uint8_t r, uint8_t g, uint8_t b)
{
    HAL_GPIO_WritePin(RED_GPIO_Port, RED_Pin, r ? GPIO_PIN_SET : GPIO_PIN_RESET);
    HAL_GPIO_WritePin(GRN_GPIO_Port, GRN_Pin, g ? GPIO_PIN_SET : GPIO_PIN_RESET);
    HAL_GPIO_WritePin(BLU_GPIO_Port, BLU_Pin, b ? GPIO_PIN_SET : GPIO_PIN_RESET);
}

static void RGB_SetForPipeline(Pipeline p)
{
    switch (p) {
        case PIPE_INLET: RGB_Set(1, 0, 1); break; /* purple */
        case PIPE_ZONE1: RGB_Set(1, 0, 0); break; /* red */
        case PIPE_ZONE2: RGB_Set(0, 1, 0); break; /* green */
        case PIPE_ZONE3: RGB_Set(0, 0, 1); break; /* blue */
        default:         RGB_Set(0, 0, 0); break;
    }
}

static void Display_SetPercent(uint8_t pct)
{
    if (pct > 99) pct = 99;
    uint8_t tens = pct / 10;
    uint8_t ones = pct % 10;

    HAL_GPIO_WritePin(DIGIT_A0_GPIO_Port, DIGIT_A0_Pin, (tens & 0x1) ? GPIO_PIN_SET : GPIO_PIN_RESET);
    HAL_GPIO_WritePin(DIGIT_A1_GPIO_Port, DIGIT_A1_Pin, (tens & 0x2) ? GPIO_PIN_SET : GPIO_PIN_RESET);
    HAL_GPIO_WritePin(DIGIT_A2_GPIO_Port, DIGIT_A2_Pin, (tens & 0x4) ? GPIO_PIN_SET : GPIO_PIN_RESET);
    HAL_GPIO_WritePin(DIGIT_A3_GPIO_Port, DIGIT_A3_Pin, (tens & 0x8) ? GPIO_PIN_SET : GPIO_PIN_RESET);

    HAL_GPIO_WritePin(DIGIT_B0_GPIO_Port, DIGIT_B0_Pin, (ones & 0x1) ? GPIO_PIN_SET : GPIO_PIN_RESET);
    HAL_GPIO_WritePin(DIGIT_B1_GPIO_Port, DIGIT_B1_Pin, (ones & 0x2) ? GPIO_PIN_SET : GPIO_PIN_RESET);
    HAL_GPIO_WritePin(DIGIT_B2_GPIO_Port, DIGIT_B2_Pin, (ones & 0x4) ? GPIO_PIN_SET : GPIO_PIN_RESET);
    HAL_GPIO_WritePin(DIGIT_B3_GPIO_Port, DIGIT_B3_Pin, (ones & 0x8) ? GPIO_PIN_SET : GPIO_PIN_RESET);
}

static void HCSR04_Trigger(void)
{
    HAL_GPIO_WritePin(HCSR04_TRIG_GPIO_Port, HCSR04_TRIG_Pin, GPIO_PIN_SET);
    /* ~10us pulse; brief, bounded, and standard practice for this sensor. */
    for (volatile uint32_t i = 0; i < 160; i++) { __NOP(); }
    HAL_GPIO_WritePin(HCSR04_TRIG_GPIO_Port, HCSR04_TRIG_Pin, GPIO_PIN_RESET);
    echo_measurement_pending = 1;
    echo_measurement_start_tick = HAL_GetTick();
}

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

static void HCSR04_Service(uint32_t now)
{
    if (echo_new_sample) {
        echo_new_sample = 0;
        echo_measurement_pending = 0;
        float pulse_us = (float)echo_pulse_ticks * TIM5_TICK_US;
        float cm = pulse_us / 58.0f;
        water_depth_percent = Distance_ToPercent(cm);
        Display_SetPercent(water_depth_percent);
    } else if (echo_measurement_pending &&
               (uint32_t)(now - echo_measurement_start_tick) >= HCSR04_TIMEOUT_MS) {
        echo_measurement_pending = 0;
    }

    if (!echo_measurement_pending &&
        (uint32_t)(now - hcsr04_last_trigger_tick) >= HCSR04_PERIOD_MS) {
        hcsr04_last_trigger_tick = now;
        HCSR04_Trigger();
    }
}

static void RPM_ResetForNewCommand(uint32_t now)
{
    rpm_phase = RPMPH_SETTLING;
    rpm_phase_start_tick = now;
}

/* Strictly real-time (HAL_GetTick, milliseconds) — never scaled by the
 * simulated wall clock. */
static void RPM_Service(uint32_t now)
{
    switch (rpm_phase) {
        case RPMPH_SETTLING:
            if ((uint32_t)(now - rpm_phase_start_tick) >= RPM_SETTLE_MS) {
                rpm_window_start_count = rpm_tick_count;
                rpm_phase_start_tick = now;
                rpm_phase = RPMPH_MEASURING;
            }
            break;
        case RPMPH_MEASURING:
        default: {
            uint32_t elapsed = now - rpm_phase_start_tick;
            if (elapsed >= RPM_MEASURE_MS) {
                uint32_t pulses = rpm_tick_count - rpm_window_start_count;
                current_rpm = (uint16_t)((pulses * 60u * 1000u) /
                                          (RPM_PULSES_PER_REV * RPM_MEASURE_MS));
                /* Start the next window immediately rather than freezing,
                 * so RPM keeps tracking mid-pipeline speed changes. */
                rpm_window_start_count = rpm_tick_count;
                rpm_phase_start_tick = now;
            }
            break;
        }
    }
    if (active_pipeline == PIPE_NONE) {
        current_rpm = 0;
    }
}

static uint8_t ADC_ReadDutyPercent(void)
{
    HAL_ADC_Start(&hadc1);
    HAL_ADC_PollForConversion(&hadc1, 10);
    uint32_t raw = HAL_ADC_GetValue(&hadc1);
    HAL_ADC_Stop(&hadc1);
    return (uint8_t)((raw * 100u) / 4095u);
}

static uint8_t Schedule_ActiveAt(uint8_t hour, Pipeline *out_pipe, uint8_t *out_pwm_percent)
{
    if (hour >= cfg.inlet_start_hour && hour < cfg.inlet_stop_hour) {
        *out_pipe = PIPE_INLET;
        *out_pwm_percent = (cfg.inlet_pwm_option == 0) ? 0 /* manual, set live */
                                                         : kPwmOptionPercent[cfg.inlet_pwm_option];
        return 1;
    }
    for (uint8_t i = 0; i < 3; i++) {
        if (hour >= cfg.zone_start_hour[i] && hour < cfg.zone_stop_hour[i]) {
            *out_pipe = (Pipeline)(PIPE_ZONE1 + (cfg.zone_order[i] - 1));
            *out_pwm_percent = kPwmOptionPercent[cfg.zone_pwm_option[i]];
            return 1;
        }
    }
    *out_pipe = PIPE_NONE;
    *out_pwm_percent = 0;
    return 0;
}

static void Report_PrintHeader(void)
{
    printf("\r\n Wall-Clock Time | Zone/Inlet | Motor Speed %%PWM | Motor RPM | Reservoir Water Depth\r\n");
    printf("-----------------+------------+------------------+-----------+-----------------------\r\n");
}

static const char *Pipeline_Name(Pipeline p)
{
    switch (p) {
        case PIPE_INLET: return "INLET";
        case PIPE_ZONE1: return "ZONE1";
        case PIPE_ZONE2: return "ZONE2";
        case PIPE_ZONE3: return "ZONE3";
        default:         return "";
    }
}

static void Report_PrintRecord(const StatusRecord *r)
{
    if (r->pipeline == PIPE_NONE) {
        printf("      %02u:00      |            |                  |  %4u RPM |         %2u%%\r\n",
               r->hour, r->rpm, r->depth_percent);
    } else {
        printf("      %02u:00      |   %-5s    |       %3u%%      |  %4u RPM |         %2u%%\r\n",
               r->hour, Pipeline_Name(r->pipeline), r->pwm_percent, r->rpm, r->depth_percent);
    }
}

static void EnterEmptyReservoirError(void)
{
    Motor_Stop();
    printf("\r\n*** RESERVOIR IS EMPTY ***\r\n");
    HAL_GPIO_WritePin(LD2_GPIO_Port, LD2_Pin, GPIO_PIN_RESET);
    sys_state = SYS_EMPTY_RESERVOIR_ERROR;
}

static void Pipeline_Begin(Pipeline p, uint8_t pwm_percent, uint32_t now)
{
    Motor_Stop();
    Servo_MoveTo(p);
    RGB_SetForPipeline(p);
    active_pipeline = p;
    active_pwm_percent = pwm_percent;
    pipeline_phase = PPH_SETTLING;
    pipeline_settle_start = now;
    RPM_ResetForNewCommand(now);

    if (p != PIPE_INLET) {
        reservoir_was_filled = 1;
    }
}

static void Pipeline_End(uint32_t now)
{
    (void)now;
    Motor_Stop();
    active_pipeline = PIPE_NONE;
    active_pwm_percent = 0;
    pipeline_phase = PPH_IDLE;
    RGB_SetForPipeline(PIPE_NONE);
}

static void Setup_PrintSummary(void)
{
    printf("\r\n===== Configuration Summary =====\r\n");
    printf("Inlet   : PWM option %u, hours %02u-%02u\r\n",
           cfg.inlet_pwm_option, cfg.inlet_start_hour, cfg.inlet_stop_hour);
    for (uint8_t i = 0; i < 3; i++) {
        printf("Slot %u  : Zone %u, PWM option %u, hours %02u-%02u\r\n",
               i + 1, cfg.zone_order[i], cfg.zone_pwm_option[i],
               cfg.zone_start_hour[i], cfg.zone_stop_hour[i]);
    }
    printf("==================================\r\n");
}

static uint8_t Setup_IntervalsOverlap(uint8_t s1, uint8_t e1, uint8_t s2, uint8_t e2)
{
    return (s1 < e2) && (s2 < e1);
}

static uint8_t Setup_ValidateSchedule(void)
{
    uint8_t starts[4], ends[4];
    starts[0] = cfg.inlet_start_hour; ends[0] = cfg.inlet_stop_hour;
    for (uint8_t i = 0; i < 3; i++) {
        starts[i + 1] = cfg.zone_start_hour[i];
        ends[i + 1]   = cfg.zone_stop_hour[i];
    }
    for (uint8_t i = 0; i < 4; i++) {
        for (uint8_t j = i + 1; j < 4; j++) {
            if (Setup_IntervalsOverlap(starts[i], ends[i], starts[j], ends[j])) {
                return 0;
            }
        }
    }
    return 1;
}

static void Setup_Run(void)
{
    printf("\r\n===== ECE298 Water Reservoir System — SETUP =====\r\n");

    cfg.inlet_pwm_option = (uint8_t)UART_PromptInt("Inlet PWM option (0=manual pot, 1-3=fixed): ", 0, 3);

    uint8_t used[4] = {0, 0, 0, 0}; /* index 1..3 */
    for (uint8_t slot = 0; slot < 3; slot++) {
        char prompt[48];
        for (;;) {
            snprintf(prompt, sizeof(prompt), "Zone choice for slot %u (1-3): ", slot + 1);
            long z = UART_PromptInt(prompt, 1, 3);
            if (used[z]) {
                printf("  Zone %ld already selected, choose a different zone.\r\n", z);
                continue;
            }
            used[z] = 1;
            cfg.zone_order[slot] = (uint8_t)z;
            break;
        }
        snprintf(prompt, sizeof(prompt), "PWM option for slot %u zone (1-3): ", slot + 1);
        cfg.zone_pwm_option[slot] = (uint8_t)UART_PromptInt(prompt, 1, 3);
    }

    for (;;) {
        cfg.inlet_start_hour = (uint8_t)UART_PromptInt("Inlet start hour (00-07): ", 0, 7);
        cfg.inlet_stop_hour  = (uint8_t)UART_PromptInt("Inlet stop hour (00-07): ", 0, 7);
        if (cfg.inlet_stop_hour <= cfg.inlet_start_hour) {
            printf("  Stop hour must be after start hour.\r\n");
            continue;
        }
        break;
    }

    for (uint8_t slot = 0; slot < 3; slot++) {
        char prompt[48];
        for (;;) {
            snprintf(prompt, sizeof(prompt), "Slot %u zone start hour (08-23): ", slot + 1);
            cfg.zone_start_hour[slot] = (uint8_t)UART_PromptInt(prompt, 8, 23);
            snprintf(prompt, sizeof(prompt), "Slot %u zone stop hour (09-23): ", slot + 1);
            cfg.zone_stop_hour[slot] = (uint8_t)UART_PromptInt(prompt, 9, 23);
            if (cfg.zone_stop_hour[slot] <= cfg.zone_start_hour[slot]) {
                printf("  Stop hour must be after start hour.\r\n");
                continue;
            }
            break;
        }
    }

    if (!Setup_ValidateSchedule()) {
        printf("\r\nScheduled intervals overlap — restarting setup.\r\n");
        Setup_Run();
        return;
    }

    cfg.configured = 1;
    Setup_PrintSummary();

    HAL_GPIO_WritePin(LD2_GPIO_Port, LD2_Pin, GPIO_PIN_RESET);
    Motor_Stop();
    printf("\r\nPress B1 to begin RUN_MODE.\r\n");
    sys_state = SYS_SETUP_COMPLETE;
    ld2_flash_tick = HAL_GetTick();
}

static void Run_Service(void)
{
    uint32_t now = HAL_GetTick();
    uint32_t elapsed_ms = now - run_start_tick;
    uint32_t sim_hour = elapsed_ms / SIM_MS_PER_HOUR;

    if (sim_hour >= SIM_HOURS_PER_DAY) {
        if (current_hour_record.valid) {
            Report_PrintRecord(&current_hour_record);
        }
        Motor_Stop();
        HAL_GPIO_WritePin(LD2_GPIO_Port, LD2_Pin, GPIO_PIN_RESET);
        RGB_SetForPipeline(PIPE_NONE);
        printf("\r\n===== RUN COMPLETE — simulated day finished =====\r\n");
        sys_state = SYS_FINISHED;
        return;
    }

    /* New simulated hour boundary: flush previous hour's report row. */
    if ((int32_t)sim_hour != last_reported_hour) {
        if (current_hour_record.valid) {
            Report_PrintRecord(&current_hour_record);
        }
        last_reported_hour = (int32_t)sim_hour;
        current_hour_record.hour = (uint8_t)sim_hour;
        current_hour_record.valid = 1;
    }

    Pipeline desired_pipe;
    uint8_t  desired_pwm;
    Schedule_ActiveAt((uint8_t)sim_hour, &desired_pipe, &desired_pwm);

    if (desired_pipe != active_pipeline) {
        if (desired_pipe == PIPE_NONE) {
            Pipeline_End(now);
        } else {
            Pipeline_Begin(desired_pipe, desired_pwm, now);
        }
    }

    if (pipeline_phase == PPH_SETTLING &&
        (uint32_t)(now - pipeline_settle_start) >= SERVO_SETTLE_MS) {
        pipeline_phase = PPH_ACTIVE;
    }

    if (pipeline_phase == PPH_ACTIVE) {
        if (active_pipeline == PIPE_INLET) {
            if (water_depth_percent >= RESERVOIR_FULL_PERCENT) {
                /* Manual/motor control only while reservoir is NOT FULL (<90%). */
                Motor_Stop();
            } else {
                if (cfg.inlet_pwm_option == 0) {
                    static uint32_t last_adc_tick = 0;
                    if ((uint32_t)(now - last_adc_tick) >= 100) {
                        last_adc_tick = now;
                        uint8_t new_percent = ADC_ReadDutyPercent();
                        /* Re-arm the RPM settle window on a real pot move
                         * (not ADC jitter) so a reading isn't taken mid-transient. */
                        int16_t delta = (int16_t)new_percent - (int16_t)active_pwm_percent;
                        if (delta > 3 || delta < -3) {
                            RPM_ResetForNewCommand(now);
                        }
                        active_pwm_percent = new_percent;
                    }
                }
                Motor_SetDuty(active_pwm_percent, 1 /* inlet direction */);
            }
        } else if (active_pipeline != PIPE_NONE) {
            Motor_SetDuty(active_pwm_percent, 0 /* zone direction, opposite of inlet */);
        }
    }

    HCSR04_Service(now);
    RPM_Service(now);

    /* Only meaningful once the reservoir has actually been filled. */
    if (reservoir_was_filled && water_depth_percent == 0 &&
        active_pipeline != PIPE_INLET) {
        EnterEmptyReservoirError();
        return;
    }

    current_hour_record.pipeline      = active_pipeline;
    current_hour_record.pwm_percent   = (active_pipeline == PIPE_NONE) ? 0 : active_pwm_percent;
    current_hour_record.rpm           = current_rpm;
    current_hour_record.depth_percent = water_depth_percent;
}

static void App_Init(void)
{
    /* newlib buffers stdout by default; force unbuffered so prompt strings
     * without a trailing '\n' are flushed immediately instead of appearing
     * to hang while waiting on HAL_UART_Receive. */
    setvbuf(stdout, NULL, _IONBF, 0);

    HAL_TIM_PWM_Start(&htim2, TIM_CHANNEL_1);
    HAL_TIM_PWM_Start(&htim3, TIM_CHANNEL_1);
    HAL_TIM_PWM_Start(&htim3, TIM_CHANNEL_3);
    HAL_TIM_IC_Start_IT(&htim5, TIM_CHANNEL_2);

    Motor_Stop();
    HAL_GPIO_WritePin(LD2_GPIO_Port, LD2_Pin, GPIO_PIN_RESET);
    RGB_SetForPipeline(PIPE_NONE);
    Display_SetPercent(0);

    memset(&cfg, 0, sizeof(cfg));
    memset(&current_hour_record, 0, sizeof(current_hour_record));

    sys_state = SYS_SETUP_MODE;
    Setup_Run();
}

static void App_Loop(void)
{
    uint32_t now = HAL_GetTick();

    switch (sys_state) {
        case SYS_SETUP_MODE:
            /* Setup_Run() is blocking and already advances the state by
             * the time it returns. */
            break;

        case SYS_SETUP_COMPLETE:
            if ((uint32_t)(now - ld2_flash_tick) >= 250) {
                ld2_flash_tick = now;
                HAL_GPIO_TogglePin(LD2_GPIO_Port, LD2_Pin);
            }
            if (b1_pressed_flag) {
                if (HAL_GPIO_ReadPin(B1_GPIO_Port, B1_Pin) == GPIO_PIN_SET) {
                    b1_pressed_flag = 0;
                    HAL_GPIO_WritePin(LD2_GPIO_Port, LD2_Pin, GPIO_PIN_SET);
                    run_start_tick = HAL_GetTick();
                    last_reported_hour = -1;
                    reservoir_was_filled = 0;
                    memset(&current_hour_record, 0, sizeof(current_hour_record));
                    Report_PrintHeader();
                    sys_state = SYS_RUN_MODE;
                }
            }
            break;

        case SYS_RUN_MODE:
            Run_Service();
            break;

        case SYS_FINISHED:
            break;

        case SYS_EMPTY_RESERVOIR_ERROR:
            if ((uint32_t)(now - rgb_flash_tick) >= 250) {
                rgb_flash_tick = now;
                static uint8_t on = 0;
                on = !on;
                RGB_Set(on, on, on); /* flashing white */
            }
            /* B1 intentionally not polled here — stays latched until reset. */
            break;
    }
}

static void App_OnExti(uint16_t GPIO_Pin)
{
    if (GPIO_Pin == RPM_TICK_Pin) {
        rpm_tick_count++;
    } else if (GPIO_Pin == B1_Pin) {
        if (sys_state == SYS_SETUP_COMPLETE) {
            b1_pressed_flag = 1;
        }
    }
}

static void App_OnInputCapture(TIM_HandleTypeDef *htim)
{
    if (htim->Instance != TIM5) return;

    uint32_t captured = HAL_TIM_ReadCapturedValue(htim, TIM_CHANNEL_2);

    if (echo_edge_is_rising_next) {
        echo_rise_tick = captured;
        echo_edge_is_rising_next = 0;
    } else {
        echo_pulse_ticks = captured - echo_rise_tick; /* unsigned wrap-safe */
        echo_new_sample = 1;
        echo_edge_is_rising_next = 1;
    }
}

void HAL_GPIO_EXTI_Callback(uint16_t GPIO_Pin)
{
    App_OnExti(GPIO_Pin);
}

void HAL_TIM_IC_CaptureCallback(TIM_HandleTypeDef *htim)
{
    App_OnInputCapture(htim);
}

/* USER CODE END 4 */

/**
  * @brief  This function is executed in case of error occurrence.
  * @retval None
  */
void Error_Handler(void)
{
  /* USER CODE BEGIN Error_Handler_Debug */
  /* User can add his own implementation to report the HAL error return state */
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
  /* User can add his own implementation to report the file name and line number,
     ex: printf("Wrong parameters value: file %s on line %d\r\n", file, line) */
  /* USER CODE END 6 */
}
#endif /* USE_FULL_ASSERT */
